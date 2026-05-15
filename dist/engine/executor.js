"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.workflowExecutor = exports.WorkflowExecutor = void 0;
const validation_1 = require("./validation");
const topology_1 = require("./topology");
const context_1 = require("./context");
const handlers_1 = require("./handlers");
const queue_1 = require("./queue");
class WorkflowExecutor {
    handlerRegistry;
    constructor(handlerRegistry) {
        this.handlerRegistry = handlerRegistry ?? (0, handlers_1.createDefaultRegistry)();
    }
    async executeWorkflow(params) {
        const validationResult = (0, validation_1.validateDag)(params.steps);
        if (!validationResult.valid) {
            return {
                context: (0, context_1.createExecutionContext)({
                    executionId: params.executionId,
                    workflowId: params.workflowId,
                    tenantId: params.tenantId,
                    triggerType: params.triggerType,
                    input: params.input,
                    config: params.config,
                }),
                errors: validationResult.errors.map((e) => e.message),
            };
        }
        const { levels } = (0, topology_1.computeLevels)(params.steps);
        const context = (0, context_1.createExecutionContext)({
            executionId: params.executionId,
            workflowId: params.workflowId,
            tenantId: params.tenantId,
            triggerType: params.triggerType,
            input: params.input,
            config: params.config,
        });
        if (levels.length === 0) {
            return { context, errors: ['No executable steps found'] };
        }
        const initialSteps = levels[0]?.nodeIds ?? [];
        const initialNodes = params.steps.filter((s) => initialSteps.includes(s.id));
        for (const node of initialNodes) {
            await queue_1.stepQueue.add('step-execution', {
                executionId: params.executionId,
                workflowId: params.workflowId,
                tenantId: params.tenantId,
                step: node,
                input: (0, context_1.resolveStepInput)(node, context),
                config: context.config,
                triggerType: params.triggerType,
                triggerInput: params.input,
            }, {
                attempts: context.config.retries + 1,
                backoff: {
                    type: 'fixed',
                    delay: context.config.retryDelay,
                },
            });
        }
        return { context, errors: [] };
    }
    async executeStep(step, context) {
        const handler = this.handlerRegistry[step.type];
        if (!handler) {
            return {
                stepId: step.id,
                output: {},
                status: 'failed',
                error: `No handler registered for step type "${step.type}"`,
                durationMs: 0,
            };
        }
        const startTime = Date.now();
        try {
            const output = await Promise.race([
                handler({
                    step,
                    context,
                    logger: {},
                }),
                new Promise((_, reject) => setTimeout(() => reject(new Error(`Step "${step.label}" timed out after ${context.config.timeout}ms`)), context.config.timeout)),
            ]);
            const durationMs = Date.now() - startTime;
            const result = {
                stepId: step.id,
                output: output ?? {},
                status: 'completed',
                durationMs,
            };
            context.stepResults.set(step.id, result);
            return result;
        }
        catch (error) {
            const durationMs = Date.now() - startTime;
            const errorMessage = error instanceof Error ? error.message : String(error);
            const result = {
                stepId: step.id,
                output: {},
                status: 'failed',
                error: errorMessage,
                durationMs,
            };
            context.stepResults.set(step.id, result);
            return result;
        }
    }
    async enqueueDownstreamSteps(completedStepId, allSteps, completedStepIds, context) {
        const downstreamNodes = allSteps.filter((n) => n.dependencies.includes(completedStepId));
        for (const node of downstreamNodes) {
            if (completedStepIds.has(node.id))
                continue;
            if ((0, topology_1.areDependenciesMet)(node.id, allSteps, completedStepIds)) {
                const input = (0, context_1.resolveStepInput)(node, context);
                await queue_1.stepQueue.add('step-execution', {
                    executionId: context.executionId,
                    workflowId: context.workflowId,
                    tenantId: context.tenantId,
                    step: node,
                    input,
                    config: context.config,
                    triggerType: context.triggerType,
                    triggerInput: context.input,
                }, {
                    attempts: context.config.retries + 1,
                    backoff: {
                        type: 'fixed',
                        delay: context.config.retryDelay,
                    },
                });
            }
        }
    }
}
exports.WorkflowExecutor = WorkflowExecutor;
exports.workflowExecutor = new WorkflowExecutor();
//# sourceMappingURL=executor.js.map