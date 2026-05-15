import { Worker, Job } from 'bullmq';
import IORedis from 'ioredis';
import { env } from '../config';
import { logger } from '../shared/logger';
import { STEP_QUEUE_NAME, isTransientError } from './types';
import type { DagNode, WorkflowExecutionContext, StepOutput } from './types';
import { resolveStepInput, createExecutionContext } from './context';
import { areDependenciesMet } from './topology';
import { stepQueue } from './queue';
import { createDefaultRegistry } from './handlers';
import {
  EXEC_COMPLETED_PREFIX,
  EXEC_STATE_PREFIX,
  executionJobId,
  markStepCompleted,
  trackExecutionJob,
} from './redis-state';

const redis = new IORedis(env.REDIS_URL, {
  maxRetriesPerRequest: null,
  enableOfflineQueue: false,
});

const defaultRegistry = createDefaultRegistry();

async function getCompletedStepIds(executionId: string): Promise<Set<string>> {
  const raw = await redis.smembers(`${EXEC_COMPLETED_PREFIX}${executionId}`);
  return new Set(raw);
}

interface StepJobData {
  executionId: string;
  workflowId: string;
  tenantId: string;
  step: DagNode;
  input: Record<string, unknown>;
  config: WorkflowExecutionContext['config'];
  triggerType: string;
  triggerInput: Record<string, unknown>;
  allSteps?: DagNode[];
}

export const stepWorker = new Worker<StepJobData>(
  STEP_QUEUE_NAME,
  async (job: Job<StepJobData>) => {
    const { executionId, step, config, triggerType, triggerInput } = job.data;

    logger.info(
      { executionId, stepId: step.id, stepLabel: step.label, attempt: job.attemptsMade },
      'Processing step execution',
    );

    const completedStepIds = await getCompletedStepIds(executionId);

    const context = createExecutionContext({
      executionId,
      workflowId: job.data.workflowId,
      tenantId: job.data.tenantId,
      triggerType,
      input: triggerInput,
      config,
    });

    const storedOutputs = await redis.hgetall(`${EXEC_STATE_PREFIX}${executionId}`);
    for (const [stepId, raw] of Object.entries(storedOutputs)) {
      const parsed = JSON.parse(raw) as StepOutput;
      context.stepResults.set(stepId, {
        ...parsed,
        status: parsed.status as StepOutput['status'],
      });
    }

    const handler = defaultRegistry[step.type];
    if (!handler) {
      const failedOutput: StepOutput = {
        stepId: step.id,
        output: {},
        status: 'failed',
        error: `No handler registered for step type "${step.type}"`,
        durationMs: 0,
        attempt: job.attemptsMade,
      };
      return failedOutput;
    }

    const startTime = Date.now();
    const stepTimeout = (step.config?.timeout as number) ?? config.timeout;

    try {
      const output = await Promise.race([
        handler({ step, context, logger: {} }),
        new Promise<never>((_, reject) =>
          setTimeout(
            () => reject(new Error(`Step "${step.label}" timed out after ${stepTimeout}ms`)),
            stepTimeout,
          ),
        ),
      ]);

      const durationMs = Date.now() - startTime;

      const successOutput: StepOutput = {
        stepId: step.id,
        output: output ?? {},
        status: 'completed',
        durationMs,
        attempt: job.attemptsMade,
      };

      context.stepResults.set(step.id, successOutput);
      await markStepCompleted(redis, executionId, step.id, successOutput);
      completedStepIds.add(step.id);

      logger.info(
        { executionId, stepId: step.id, durationMs },
        'Step completed successfully',
      );

      const allSteps: DagNode[] = job.data.allSteps ?? [];

      if (allSteps.length > 0) {
        const downstreamNodes = allSteps.filter((n) =>
          n.dependencies.includes(step.id),
        );

        for (const node of downstreamNodes) {
          if (completedStepIds.has(node.id)) continue;

          if (areDependenciesMet(node.id, allSteps, completedStepIds)) {
            const nodeInput = resolveStepInput(node, context);
            const downstreamJobId = executionJobId(executionId, node.id);
            await stepQueue.add('step-execution', {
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
              jobId: downstreamJobId,
              attempts: config.retries + 1,
              backoff: {
                type: 'exponential',
                delay: config.retryDelay,
              },
            });
            await trackExecutionJob(redis, executionId, downstreamJobId);

            logger.info(
              { executionId, stepId: node.id, stepLabel: node.label },
              'Enqueued downstream step',
            );
          }
        }
      }

      return {
        stepId: step.id,
        status: 'completed',
        output: output ?? {},
        durationMs,
      };
    } catch (error) {
      const durationMs = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : String(error);

      const failedOutput: StepOutput = {
        stepId: step.id,
        output: {},
        status: 'failed',
        error: errorMessage,
        durationMs,
        attempt: job.attemptsMade,
      };

      context.stepResults.set(step.id, failedOutput);

      const isTransient = isTransientError(error);
      const hasRemainingAttempts = job.attemptsMade < config.retries;

      logger.error(
        { executionId, stepId: step.id, error: errorMessage, attempt: job.attemptsMade, isTransient },
        'Step execution failed',
      );

      if (isTransient && hasRemainingAttempts) {
        throw error;
      }

      return failedOutput;
    }
  },
  {
    connection: redis,
    concurrency: 10,
    lockDuration: 60_000,
  },
);

stepWorker.on('completed', (job: Job<StepJobData>) => {
  logger.info(
    { executionId: job.data.executionId, stepId: job.data.step.id, jobId: job.id },
    'Worker job completed',
  );
});

stepWorker.on('failed', (job: Job<StepJobData> | undefined, error: Error) => {
  if (job) {
    logger.error(
      {
        executionId: job.data.executionId,
        stepId: job.data.step.id,
        jobId: job.id,
        error: error.message,
        attemptsMade: job.attemptsMade,
      },
      'Worker job failed',
    );
  }
});

export async function closeWorker(): Promise<void> {
  await stepWorker.close();
  await redis.quit();
}
