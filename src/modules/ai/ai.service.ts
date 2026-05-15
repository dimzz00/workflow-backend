import OpenAI from 'openai';
import { env } from '../../config';
import { logger } from '../../shared/logger';
import { prisma } from '../../lib/prisma';
import { NotFoundError } from '../../shared/errors';

let openai: OpenAI | null = null;

function getClient(): OpenAI {
  if (!openai) {
    openai = new OpenAI({ apiKey: env.OPENAI_API_KEY || '' });
  }
  return openai;
}

const SYSTEM_WORKFLOW_GEN = `You are a workflow builder assistant. Given a natural language description, generate a workflow definition as JSON.
Return ONLY valid JSON (no markdown, no code fences) with this exact structure:
{
  "name": "workflow name",
  "description": "what it does",
  "steps": [{ "type": "trigger|action|condition|delay|webhook|ai", "label": "...", "config": {...}, "dependencies": [] }]
}
Step types:
- trigger: starts workflow (config: { triggerType: "manual"|"scheduled"|"webhook" })
- action: performs an action (config: { actionType: "http"|"log"|"transform" })
- condition: branches logic (config: { expression: "js expression using $deps" })
- delay: waits (config: { durationMs: number })
- webhook: webhook step (config: { method: "POST"|"GET" })
- ai: AI/LLM step (config: { prompt: "instruction", model: "gpt-4o-mini", temperature: 0.7 })

Connect steps by setting "dependencies" array with previous step IDs. Use step IDs like "step1", "step2" etc.
The first step(s) should have empty dependencies array.`;

const SYSTEM_STEP_SUGGEST = `You are a workflow assistant. Given the existing workflow steps, suggest the next logical step.
Return ONLY valid JSON (no markdown) with:
{
  "suggestions": [{ "type": "action|condition|delay|ai", "label": "...", "config": {...}, "reason": "why this step" }]
}`;

export const aiService = {
  async generateWorkflow(prompt: string) {
    const client = getClient();
    if (!env.OPENAI_API_KEY) {
      return this.generateWorkflowLocal(prompt);
    }

    try {
      const response = await client.chat.completions.create({
        model: env.OPENAI_MODEL,
        messages: [
          { role: 'system', content: SYSTEM_WORKFLOW_GEN },
          { role: 'user', content: prompt },
        ],
        temperature: 0.7,
        max_tokens: 2048,
      });

      const text = response.choices[0]?.message?.content ?? '';
      const cleaned = text.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
      return JSON.parse(cleaned);
    } catch (error) {
      logger.error({ error: error instanceof Error ? error.message : String(error) }, 'OpenAI generation failed, using local fallback');
      return this.generateWorkflowLocal(prompt);
    }
  },

  generateWorkflowLocal(prompt: string) {
    const name = prompt.length > 50 ? prompt.slice(0, 47) + '...' : prompt;
    const hasDelay = /wait|delay|pause|sleep/i.test(prompt);
    const hasCondition = /if|condition|check|verify|validate|approve/i.test(prompt);
    const hasAi = /ai|llm|gpt|chat|analyze|summarize|classify|extract/i.test(prompt);
    const hasWebhook = /webhook|notify|send|slack|discord|teams/i.test(prompt);

    const steps: any[] = [{ type: 'trigger', label: 'Start', config: { triggerType: 'manual' }, dependencies: [] }];
    let lastId = 'step1';
    let stepCounter = 2;

    if (hasCondition) {
      steps.push({ type: 'condition', label: 'Check Condition', config: { expression: 'true' }, dependencies: [lastId] });
      lastId = `step${stepCounter++}`;
    }

    if (hasDelay) {
      steps.push({ type: 'delay', label: 'Wait', config: { durationMs: 5000 }, dependencies: [lastId] });
      lastId = `step${stepCounter++}`;
    }

    if (hasAi) {
      steps.push({ type: 'ai', label: 'AI Processing', config: { prompt, model: 'gpt-4o-mini', temperature: 0.7 }, dependencies: [lastId] });
      lastId = `step${stepCounter++}`;
    }

    if (hasWebhook) {
      steps.push({ type: 'webhook', label: 'Send Notification', config: { method: 'POST' }, dependencies: [lastId] });
      lastId = `step${stepCounter++}`;
    }

    steps.push({ type: 'action', label: 'Complete', config: { actionType: 'log' }, dependencies: [lastId] });

    return { name, description: `AI-generated workflow: ${prompt}`, steps };
  },

  async suggestSteps(workflowId: string, prompt: string) {
    const workflow = await prisma.workflow.findUnique({
      where: { id: workflowId },
      include: { steps: { orderBy: { createdAt: 'asc' } } },
    });

    if (!workflow) throw new NotFoundError('Workflow not found');

    const existingSteps = workflow.steps.map((s) => ({
      type: s.type,
      label: s.label,
      dependencies: s.dependencies,
    }));

    const client = getClient();
    if (!env.OPENAI_API_KEY) {
      return this.suggestStepsLocal(prompt, existingSteps);
    }

    try {
      const context = JSON.stringify({ existingSteps, userPrompt: prompt });
      const response = await client.chat.completions.create({
        model: env.OPENAI_MODEL,
        messages: [
          { role: 'system', content: SYSTEM_STEP_SUGGEST },
          { role: 'user', content: context },
        ],
        temperature: 0.7,
        max_tokens: 1024,
      });

      const text = response.choices[0]?.message?.content ?? '';
      const cleaned = text.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
      return JSON.parse(cleaned);
    } catch (error) {
      logger.error({ error: error instanceof Error ? error.message : String(error) }, 'OpenAI suggestion failed, using local fallback');
      return this.suggestStepsLocal(prompt, existingSteps);
    }
  },

  suggestStepsLocal(_prompt: string, existingSteps: any[]) {
    const existingTypes = new Set(existingSteps.map((s: any) => s.type));
    const suggestions: any[] = [];

    if (!existingTypes.has('condition')) {
      suggestions.push({
        type: 'condition',
        label: 'Add Validation',
        config: { expression: '$deps.step1.status === 200' },
        reason: 'Validate the previous step output before proceeding',
      });
    }

    if (!existingTypes.has('delay')) {
      suggestions.push({
        type: 'delay',
        label: 'Add Delay',
        config: { durationMs: 5000 },
        reason: 'Wait before the next step to avoid rate limits',
      });
    }

    if (!existingTypes.has('ai')) {
      suggestions.push({
        type: 'ai',
        label: 'AI Enrichment',
        config: { prompt: 'Process and enrich the data', model: 'gpt-4o-mini', temperature: 0.3 },
        reason: 'Use AI to process or enrich the data from previous steps',
      });
    }

    return { suggestions };
  },

  isConfigured(): boolean {
    return !!env.OPENAI_API_KEY;
  },
};
