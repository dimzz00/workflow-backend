"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createDefaultRegistry = createDefaultRegistry;
function delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
const manualTrigger = async ({ step }) => {
    return {
        triggered: true,
        type: 'manual',
        stepLabel: step.label,
        timestamp: new Date().toISOString(),
    };
};
const scheduledTrigger = async ({ step, context }) => {
    return {
        triggered: true,
        type: 'scheduled',
        stepLabel: step.label,
        schedule: step.config.schedule,
        input: context.input,
        timestamp: new Date().toISOString(),
    };
};
const webhookTrigger = async ({ step, context }) => {
    return {
        triggered: true,
        type: 'webhook',
        stepLabel: step.label,
        payload: context.input,
        timestamp: new Date().toISOString(),
    };
};
const httpRequest = async ({ step }) => {
    const { url, method = 'GET', headers = {}, body } = step.config;
    if (!url) {
        throw new Error(`HTTP step "${step.label}" has no URL configured`);
    }
    const response = await fetch(url, {
        method: String(method),
        headers: { 'Content-Type': 'application/json', ...headers },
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
const condition = async ({ step, context }) => {
    const { expression, value, fallback } = step.config;
    const depOutputs = {};
    for (const [stepId, result] of context.stepResults) {
        if (result.status === 'completed') {
            depOutputs[stepId] = result.output;
        }
    }
    let result;
    if (expression && typeof expression === 'string') {
        const expressionFn = new Function('$deps', '$input', `"use strict"; return (${expression});`);
        result = expressionFn(depOutputs, context.input);
    }
    else {
        result = value ?? true;
    }
    return {
        condition: Boolean(result),
        result,
        fallback: !result ? fallback : undefined,
    };
};
const code = async ({ step, context }) => {
    const { source } = step.config;
    if (!source) {
        throw new Error(`Code step "${step.label}" has no source configured`);
    }
    const depOutputs = {};
    for (const [stepId, result] of context.stepResults) {
        if (result.status === 'completed') {
            depOutputs[stepId] = result.output;
        }
    }
    const fn = new Function('$deps', '$input', `"use strict"; ${source}`);
    return fn(depOutputs, context.input);
};
const delayStep = async ({ step }) => {
    const { durationMs = 1_000 } = step.config;
    await delay(durationMs);
    return { delayed: true, durationMs, completedAt: new Date().toISOString() };
};
const transform = async ({ step, context }) => {
    const { template } = step.config;
    if (!template) {
        return {};
    }
    const depOutputs = {};
    for (const [stepId, result] of context.stepResults) {
        if (result.status === 'completed') {
            depOutputs[stepId] = result.output;
        }
    }
    const result = {};
    for (const [key, expr] of Object.entries(template)) {
        const fn = new Function('$deps', '$input', `"use strict"; return (${expr});`);
        result[key] = fn(depOutputs, context.input);
    }
    return result;
};
function createDefaultRegistry() {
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
    };
}
//# sourceMappingURL=handlers.js.map