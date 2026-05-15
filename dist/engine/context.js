"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resolveStepInput = resolveStepInput;
exports.aggregateOutputs = aggregateOutputs;
exports.getStepOutput = getStepOutput;
exports.allStepsCompleted = allStepsCompleted;
exports.allStepsSucceeded = allStepsSucceeded;
exports.getFailedSteps = getFailedSteps;
exports.createExecutionContext = createExecutionContext;
function resolveStepInput(step, context) {
    const input = {};
    if (step.dependencies.length === 0) {
        return { ...context.input, ...step.config };
    }
    const depOutputs = {};
    for (const depId of step.dependencies) {
        const result = context.stepResults.get(depId);
        if (result && result.status === 'completed') {
            depOutputs[depId] = result.output;
        }
    }
    input.$dependencies = depOutputs;
    input.$trigger = { ...context.input };
    const mergedOutputs = {};
    for (const depOutput of Object.values(depOutputs)) {
        Object.assign(mergedOutputs, depOutput);
    }
    input.$previous = mergedOutputs;
    return { ...input, ...step.config };
}
function aggregateOutputs(context) {
    const aggregated = {};
    for (const [stepId, output] of context.stepResults) {
        aggregated[stepId] = {
            status: output.status,
            output: output.output,
            error: output.error,
            durationMs: output.durationMs,
        };
    }
    return aggregated;
}
function getStepOutput(context, stepId) {
    return context.stepResults.get(stepId);
}
function allStepsCompleted(context) {
    for (const [, output] of context.stepResults) {
        if (output.status === 'pending' || output.status === 'running') {
            return false;
        }
    }
    return true;
}
function allStepsSucceeded(context) {
    for (const [, output] of context.stepResults) {
        if (output.status === 'failed') {
            return false;
        }
    }
    return allStepsCompleted(context);
}
function getFailedSteps(context) {
    const failed = [];
    for (const [, output] of context.stepResults) {
        if (output.status === 'failed') {
            failed.push(output);
        }
    }
    return failed;
}
function createExecutionContext(params) {
    return {
        executionId: params.executionId,
        workflowId: params.workflowId,
        tenantId: params.tenantId,
        triggerType: params.triggerType,
        input: params.input,
        stepResults: new Map(),
        startedAt: new Date(),
        config: {
            timeout: params.config?.timeout ?? 300_000,
            retries: params.config?.retries ?? 3,
            retryDelay: params.config?.retryDelay ?? 1_000,
            concurrency: params.config?.concurrency ?? 1,
        },
    };
}
//# sourceMappingURL=context.js.map