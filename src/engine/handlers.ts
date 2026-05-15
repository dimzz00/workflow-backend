import { StepHandler, StepHandlerRegistry } from './types';

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const manualTrigger: StepHandler = async ({ step }) => {
  return {
    triggered: true,
    type: 'manual',
    stepLabel: step.label,
    timestamp: new Date().toISOString(),
  };
};

const scheduledTrigger: StepHandler = async ({ step, context }) => {
  return {
    triggered: true,
    type: 'scheduled',
    stepLabel: step.label,
    schedule: step.config.schedule,
    input: context.input,
    timestamp: new Date().toISOString(),
  };
};

const webhookTrigger: StepHandler = async ({ step, context }) => {
  return {
    triggered: true,
    type: 'webhook',
    stepLabel: step.label,
    payload: context.input,
    timestamp: new Date().toISOString(),
  };
};

const httpRequest: StepHandler = async ({ step }) => {
  const { url, method = 'GET', headers = {}, body } = step.config as {
    url?: string;
    method?: string;
    headers?: Record<string, string>;
    body?: unknown;
  };

  if (!url) {
    throw new Error(`HTTP step "${step.label}" has no URL configured`);
  }

  const response = await fetch(url, {
    method: String(method),
    headers: { 'Content-Type': 'application/json', ...headers } as Record<string, string>,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await response.json();

  return {
    status: response.status,
    statusText: response.statusText,
    headers: Object.fromEntries(response.headers.entries()),
    data,
  };
};

const condition: StepHandler = async ({ step, context }) => {
  const { expression, value, fallback } = step.config as {
    expression?: string;
    value?: unknown;
    fallback?: unknown;
  };

  const depOutputs: Record<string, unknown> = {};
  for (const [stepId, result] of context.stepResults) {
    if (result.status === 'completed') {
      depOutputs[stepId] = result.output;
    }
  }

  let result: unknown;

  if (expression && typeof expression === 'string') {
    const expressionFn = new Function(
      '$deps',
      '$input',
      `"use strict"; return (${expression});`,
    );
    result = expressionFn(depOutputs, context.input);
  } else {
    result = value ?? true;
  }

  return {
    condition: Boolean(result),
    result,
    fallback: !result ? fallback : undefined,
  };
};

const code: StepHandler = async ({ step, context }) => {
  const { source } = step.config as { source?: string };

  if (!source) {
    throw new Error(`Code step "${step.label}" has no source configured`);
  }

  const depOutputs: Record<string, unknown> = {};
  for (const [stepId, result] of context.stepResults) {
    if (result.status === 'completed') {
      depOutputs[stepId] = result.output;
    }
  }

  const fn = new Function(
    '$deps',
    '$input',
    `"use strict"; ${source}`,
  );

  return fn(depOutputs, context.input);
};

const delayStep: StepHandler = async ({ step }) => {
  const { durationMs = 1_000 } = step.config as { durationMs?: number };
  await delay(durationMs);
  return { delayed: true, durationMs, completedAt: new Date().toISOString() };
};

const llm: StepHandler = async ({ step, context }) => {
  const { prompt, model = 'gpt-4o-mini', temperature = 0.7, systemPrompt } = step.config as {
    prompt?: string;
    model?: string;
    temperature?: number;
    systemPrompt?: string;
  };

  if (!prompt) {
    throw new Error(`AI step "${step.label}" has no prompt configured`);
  }

  const depOutputs: Record<string, unknown> = {};
  for (const [stepId, result] of context.stepResults) {
    if (result.status === 'completed') {
      depOutputs[stepId] = result.output;
    }
  }

  const messages: { role: 'system' | 'user'; content: string }[] = [];
  if (systemPrompt) {
    messages.push({ role: 'system', content: systemPrompt });
  }

  const renderedPrompt = prompt.replace(/\{\{(.+?)\}\}/g, (_: string, key: string) => {
    const trimmed = key.trim();
    if (trimmed === '$input') return JSON.stringify(context.input);
    if (trimmed.startsWith('$deps.')) {
      const depKey = trimmed.slice(6);
      return JSON.stringify(depOutputs[depKey]);
    }
    return `{{${trimmed}}}`;
  });

  messages.push({ role: 'user', content: renderedPrompt });

  try {
    const { OpenAI } = await import('openai');
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return {
        llmResponse: `[AI step skipped - no OPENAI_API_KEY configured]`,
        prompt: renderedPrompt,
        model,
        simulated: true,
      };
    }

    const client = new OpenAI({ apiKey });
    const response = await client.chat.completions.create({
      model,
      messages,
      temperature,
      max_tokens: 1024,
    });

    const content = response.choices[0]?.message?.content ?? '';
    return { llmResponse: content, model, usage: response.usage, prompt: renderedPrompt };
  } catch (error) {
    throw new Error(`AI step "${step.label}" failed: ${error instanceof Error ? error.message : String(error)}`);
  }
};

const transform: StepHandler = async ({ step, context }) => {
  const { template } = step.config as { template?: Record<string, string> };

  if (!template) {
    return {};
  }

  const depOutputs: Record<string, unknown> = {};
  for (const [stepId, result] of context.stepResults) {
    if (result.status === 'completed') {
      depOutputs[stepId] = result.output;
    }
  }

  const result: Record<string, unknown> = {};
  for (const [key, expr] of Object.entries(template)) {
    const fn = new Function(
      '$deps',
      '$input',
      `"use strict"; return (${expr});`,
    );
    result[key] = fn(depOutputs, context.input);
  }

  return result;
};

export function createDefaultRegistry(): StepHandlerRegistry {
  return {
    'trigger:manual': manualTrigger,
    'trigger:scheduled': scheduledTrigger,
    'trigger:webhook': webhookTrigger,
    action: httpRequest,
    'action:http': httpRequest,
    condition,
    code,
    delay: delayStep,
    transform,
    ai: llm,
    llm,
  };
}
