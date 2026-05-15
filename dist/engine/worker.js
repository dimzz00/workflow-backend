"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.stepWorker = void 0;
exports.closeWorker = closeWorker;
const bullmq_1 = require("bullmq");
const ioredis_1 = __importDefault(require("ioredis"));
const config_1 = require("../config");
const logger_1 = require("../shared/logger");
const types_1 = require("./types");
const context_1 = require("./context");
const topology_1 = require("./topology");
const queue_1 = require("./queue");
const handlers_1 = require("./handlers");
const redis = new ioredis_1.default(config_1.env.REDIS_URL, {
    maxRetriesPerRequest: null,
    enableOfflineQueue: false,
});
const EXEC_STATE_PREFIX = 'wf:exec:';
const EXEC_COMPLETED_PREFIX = 'wf:completed:';
const defaultRegistry = (0, handlers_1.createDefaultRegistry)();
async function getCompletedStepIds(executionId) {
    const raw = await redis.smembers(`${EXEC_COMPLETED_PREFIX}${executionId}`);
    return new Set(raw);
}
async function markStepCompleted(executionId, stepId, output) {
    await redis.multi()
        .sadd(`${EXEC_COMPLETED_PREFIX}${executionId}`, stepId)
        .hset(`${EXEC_STATE_PREFIX}${executionId}`, stepId, JSON.stringify(output))
        .exec();
}
exports.stepWorker = new bullmq_1.Worker(types_1.STEP_QUEUE_NAME, async (job) => {
    const { executionId, step, config, triggerType, triggerInput } = job.data;
    logger_1.logger.info({ executionId, stepId: step.id, stepLabel: step.label, attempt: job.attemptsMade }, 'Processing step execution');
    const completedStepIds = await getCompletedStepIds(executionId);
    const context = (0, context_1.createExecutionContext)({
        executionId,
        workflowId: job.data.workflowId,
        tenantId: job.data.tenantId,
        triggerType,
        input: triggerInput,
        config,
    });
    const storedOutputs = await redis.hgetall(`${EXEC_STATE_PREFIX}${executionId}`);
    for (const [stepId, raw] of Object.entries(storedOutputs)) {
        const parsed = JSON.parse(raw);
        context.stepResults.set(stepId, {
            ...parsed,
            status: parsed.status,
        });
    }
    const handler = defaultRegistry[step.type];
    if (!handler) {
        const failedOutput = {
            stepId: step.id,
            output: {},
            status: 'failed',
            error: `No handler registered for step type "${step.type}"`,
            durationMs: 0,
            attempt: job.attemptsMade,
        };
        await markStepCompleted(executionId, step.id, failedOutput);
        throw new Error(`No handler registered for step type "${step.type}"`);
    }
    const startTime = Date.now();
    try {
        const output = await Promise.race([
            handler({ step, context, logger: {} }),
            new Promise((_, reject) => setTimeout(() => reject(new Error(`Step "${step.label}" timed out after ${config.timeout}ms`)), config.timeout)),
        ]);
        const durationMs = Date.now() - startTime;
        const successOutput = {
            stepId: step.id,
            output: output ?? {},
            status: 'completed',
            durationMs,
            attempt: job.attemptsMade,
        };
        context.stepResults.set(step.id, successOutput);
        await markStepCompleted(executionId, step.id, successOutput);
        completedStepIds.add(step.id);
        logger_1.logger.info({ executionId, stepId: step.id, durationMs }, 'Step completed successfully');
        const allStepsRaw = await redis.get(`${EXEC_STATE_PREFIX}${executionId}:steps`);
        const allSteps = allStepsRaw
            ? JSON.parse(allStepsRaw)
            : job.data.allSteps ?? [];
        if (allSteps.length > 0) {
            const downstreamNodes = allSteps.filter((n) => n.dependencies.includes(step.id));
            for (const node of downstreamNodes) {
                if (completedStepIds.has(node.id))
                    continue;
                if ((0, topology_1.areDependenciesMet)(node.id, allSteps, completedStepIds)) {
                    const nodeInput = (0, context_1.resolveStepInput)(node, context);
                    await queue_1.stepQueue.add('step-execution', {
                        executionId,
                        workflowId: job.data.workflowId,
                        tenantId: job.data.tenantId,
                        step: node,
                        input: nodeInput,
                        config,
                        triggerType,
                        triggerInput,
                        allSteps,
                    }, {
                        attempts: config.retries + 1,
                        backoff: {
                            type: 'fixed',
                            delay: config.retryDelay,
                        },
                    });
                    logger_1.logger.info({ executionId, stepId: node.id, stepLabel: node.label }, 'Enqueued downstream step');
                }
            }
        }
        return {
            stepId: step.id,
            status: 'completed',
            output: output ?? {},
            durationMs,
        };
    }
    catch (error) {
        const durationMs = Date.now() - startTime;
        const errorMessage = error instanceof Error ? error.message : String(error);
        const failedOutput = {
            stepId: step.id,
            output: {},
            status: 'failed',
            error: errorMessage,
            durationMs,
            attempt: job.attemptsMade,
        };
        context.stepResults.set(step.id, failedOutput);
        await markStepCompleted(executionId, step.id, failedOutput);
        logger_1.logger.error({ executionId, stepId: step.id, error: errorMessage, attempt: job.attemptsMade }, 'Step execution failed');
        throw error;
    }
}, {
    connection: new ioredis_1.default(config_1.env.REDIS_URL, {
        maxRetriesPerRequest: null,
        enableOfflineQueue: false,
    }),
    concurrency: 10,
    lockDuration: 60_000,
});
exports.stepWorker.on('completed', (job) => {
    logger_1.logger.info({ executionId: job.data.executionId, stepId: job.data.step.id, jobId: job.id }, 'Worker job completed');
});
exports.stepWorker.on('failed', (job, error) => {
    if (job) {
        logger_1.logger.error({
            executionId: job.data.executionId,
            stepId: job.data.step.id,
            jobId: job.id,
            error: error.message,
            attemptsMade: job.attemptsMade,
        }, 'Worker job failed');
    }
});
async function closeWorker() {
    await exports.stepWorker.close();
    await redis.quit();
}
//# sourceMappingURL=worker.js.map