import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { redis } from '../lib/redis';
import { logger } from '../shared/logger';
import { validateDag } from './validation';
import { computeLevels } from './topology';
import { stepQueue, stepQueueEvents, closeQueues } from './queue';
import {
  cleanupExecutionRedis,
  EXEC_JOBS_PREFIX,
  executionJobId,
  trackExecutionJob,
} from './redis-state';
import type { DagNode, WorkflowExecutionContext } from './types';

interface StartExecutionParams {
  executionId: string;
  workflowId: string;
  tenantId: string;
  triggerType: string;
  steps: DagNode[];
  input: Record<string, unknown>;
  config: WorkflowExecutionContext['config'];
}

class WorkflowOrchestrator {
  private initialized = false;

  async initialize(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;

    stepQueueEvents.on('completed', async ({ jobId, returnvalue }) => {
      try {
        const job = await stepQueue.getJob(jobId);
        if (!job) return;

        const data = job.data as {
          executionId: string;
          step: DagNode;
          allSteps?: DagNode[];
        };

        const result = typeof returnvalue === 'string'
          ? JSON.parse(returnvalue)
          : returnvalue;

        await this.handleStepCompleted(data.executionId, data.step.id, result);
      } catch (error) {
        logger.error(
          { jobId, error: error instanceof Error ? error.message : String(error) },
          'Orchestrator failed to handle step completion event',
        );
      }
    });

    stepQueueEvents.on('failed', async ({ jobId, failedReason }) => {
      try {
        const job = await stepQueue.getJob(jobId);
        if (!job) return;

        const data = job.data as {
          executionId: string;
          step: DagNode;
        };

        await this.handleStepFailed(
          data.executionId,
          data.step.id,
          failedReason,
        );
      } catch (error) {
        logger.error(
          { jobId, error: error instanceof Error ? error.message : String(error) },
          'Orchestrator failed to handle step failure event',
        );
      }
    });

    logger.info('Workflow orchestrator initialized');
  }

  async startExecution(params: StartExecutionParams): Promise<void> {
    const validationResult = validateDag(params.steps);

    if (!validationResult.valid) {
      const errorMessage = validationResult.errors.map((e) => e.message).join('; ');

      await prisma.execution.update({
        where: { id: params.executionId },
        data: {
          status: 'failed',
          error: errorMessage,
          completedAt: new Date(),
        },
      });

      logger.error(
        { executionId: params.executionId, errors: validationResult.errors },
        'DAG validation failed, execution aborted',
      );

      return;
    }

    const { sorted } = computeLevels(params.steps);

    await prisma.execution.update({
      where: { id: params.executionId },
      data: {
        status: 'running',
        startedAt: new Date(),
      },
    });

    const level0Ids = sorted.filter((id) => {
      const node = params.steps.find((s) => s.id === id);
      return node && node.dependencies.length === 0;
    });

    const level0Nodes = params.steps.filter((s) => level0Ids.includes(s.id));

    await prisma.stepExecution.updateMany({
      where: {
        executionId: params.executionId,
        stepId: { in: level0Ids },
      },
      data: { status: 'running', startedAt: new Date() },
    });

    for (const node of level0Nodes) {
      const jobId = executionJobId(params.executionId, node.id);
      await stepQueue.add(
        'step-execution',
        {
          executionId: params.executionId,
          workflowId: params.workflowId,
          tenantId: params.tenantId,
          step: node,
          input: {},
          config: params.config,
          triggerType: params.triggerType,
          triggerInput: params.input,
          allSteps: params.steps,
        },
        {
          jobId,
          attempts: params.config.retries + 1,
          backoff: { type: 'exponential', delay: params.config.retryDelay },
        },
      );
      await trackExecutionJob(redis, params.executionId, jobId);
    }

    await prisma.executionLog.create({
      data: {
        executionId: params.executionId,
        level: 'info',
        message: `Execution started with ${level0Nodes.length} initial step(s)`,
        metadata: {
          stepCount: params.steps.length,
          level0Count: level0Nodes.length,
        },
      },
    });

    logger.info(
      {
        executionId: params.executionId,
        stepCount: params.steps.length,
        initialSteps: level0Ids.length,
      },
      'Execution started via orchestrator',
    );
  }

  private async handleStepCompleted(
    executionId: string,
    stepId: string,
    result: any,
  ): Promise<void> {
    const output = result?.output ?? {};
    const durationMs = result?.durationMs ?? 0;
    const resultStatus = result?.status;
    const resultError = result?.error;

    const stepExecution = await prisma.stepExecution.findUnique({
      where: { executionId_stepId: { executionId, stepId } },
    });

    if (!stepExecution) {
      logger.warn({ executionId, stepId }, 'StepExecution record not found for completed step');
      return;
    }

    if (resultStatus === 'failed') {
      await prisma.stepExecution.update({
        where: { id: stepExecution.id },
        data: {
          status: 'failed',
          error: resultError ?? 'Step failed (non-retryable error)',
          attempt: result?.attempt ?? stepExecution.attempt,
          completedAt: new Date(),
        },
      });

      await prisma.executionLog.create({
        data: {
          executionId,
          stepId,
          level: 'error',
          message: `Step failed (non-retryable): ${resultError ?? 'Unknown error'}`,
          metadata: { durationMs, error: resultError, attempt: result?.attempt },
        },
      });

      await prisma.execution.update({
        where: { id: executionId },
        data: {
          status: 'failed',
          error: resultError ?? 'Step failed (non-retryable error)',
          completedAt: new Date(),
        },
      });

      await cleanupExecutionRedis(redis, executionId);

      logger.info(
        { executionId, stepId, error: resultError },
        'Execution marked as failed due to non-retryable step error',
      );

      return;
    }

    await prisma.stepExecution.update({
      where: { id: stepExecution.id },
      data: {
        status: 'completed',
        output: output as Prisma.InputJsonValue,
        durationMs,
        completedAt: new Date(),
      },
    });

    await prisma.executionLog.create({
      data: {
        executionId,
        stepId,
        level: 'info',
        message: `Step completed in ${durationMs}ms`,
        metadata: { durationMs },
      },
    });

    await this.checkExecutionCompletion(executionId);
  }

  private async handleStepFailed(
    executionId: string,
    stepId: string,
    errorMessage: string,
  ): Promise<void> {
    const stepExecution = await prisma.stepExecution.findUnique({
      where: { executionId_stepId: { executionId, stepId } },
    });

    if (!stepExecution) {
      logger.warn({ executionId, stepId }, 'StepExecution record not found for failed step');
      return;
    }

    await prisma.stepExecution.update({
      where: { id: stepExecution.id },
      data: {
        status: 'failed',
        error: errorMessage,
        completedAt: new Date(),
      },
    });

    await prisma.executionLog.create({
      data: {
        executionId,
        stepId,
        level: 'error',
        message: `Step failed: ${errorMessage}`,
        metadata: { error: errorMessage },
      },
    });

    await prisma.execution.update({
      where: { id: executionId },
      data: {
        status: 'failed',
        error: errorMessage,
        completedAt: new Date(),
      },
    });

    await cleanupExecutionRedis(redis, executionId);

    logger.info(
      { executionId, stepId, error: errorMessage },
      'Execution marked as failed due to step failure',
    );
  }

  private async checkExecutionCompletion(executionId: string): Promise<void> {
    const pendingCount = await prisma.stepExecution.count({
      where: {
        executionId,
        status: { notIn: ['completed', 'failed', 'skipped'] },
      },
    });

    if (pendingCount > 0) return;

    const stepExecutions = await prisma.stepExecution.findMany({
      where: { executionId },
    });

    if (stepExecutions.length === 0) return;

    const anyFailed = stepExecutions.some((se) => se.status === 'failed');

    const completedSteps = stepExecutions.filter((se) => se.status === 'completed');
    const totalDurationMs = completedSteps.reduce((sum, se) => sum + (se.durationMs ?? 0), 0);

    const aggregatedOutput: Record<string, unknown> = {};
    for (const se of completedSteps) {
      aggregatedOutput[se.stepId] = se.output ?? {};
    }

    if (anyFailed) {
      const failedStep = stepExecutions.find((se) => se.status === 'failed');

      await prisma.execution.update({
        where: { id: executionId },
        data: {
          status: 'failed',
          error: failedStep?.error ?? 'One or more steps failed',
          completedAt: new Date(),
          durationMs: totalDurationMs,
          output: aggregatedOutput as Prisma.InputJsonValue,
        },
      });

      await prisma.executionLog.create({
        data: {
          executionId,
          level: 'error',
          message: 'Execution completed with failures',
          metadata: {
            totalSteps: stepExecutions.length,
            failedSteps: stepExecutions.filter((se) => se.status === 'failed').length,
            completedSteps: completedSteps.length,
          },
        },
      });
    } else {
      await prisma.execution.update({
        where: { id: executionId },
        data: {
          status: 'completed',
          output: aggregatedOutput as Prisma.InputJsonValue,
          completedAt: new Date(),
          durationMs: totalDurationMs,
        },
      });

      await prisma.executionLog.create({
        data: {
          executionId,
          level: 'info',
          message: 'Execution completed successfully',
          metadata: {
            totalSteps: stepExecutions.length,
            durationMs: totalDurationMs,
          },
        },
      });
    }

    await cleanupExecutionRedis(redis, executionId);

    logger.info(
      {
        executionId,
        status: anyFailed ? 'failed' : 'completed',
        stepsTotal: stepExecutions.length,
        durationMs: totalDurationMs,
      },
      'Execution finalized',
    );
  }

  async cancelExecution(executionId: string): Promise<void> {
    const jobIds = await redis.smembers(`${EXEC_JOBS_PREFIX}${executionId}`);
    let cancelledJobs = 0;

    for (const jobId of jobIds) {
      const job = await stepQueue.getJob(jobId);
      if (job) {
        await job.remove();
        cancelledJobs++;
      }
    }

    await cleanupExecutionRedis(redis, executionId);

    await prisma.stepExecution.updateMany({
      where: { executionId, status: { in: ['pending', 'running'] } },
      data: { status: 'skipped' },
    });

    logger.info(
      { executionId, cancelledJobs },
      'Execution cancelled, remaining jobs removed',
    );
  }

  async shutdown(): Promise<void> {
    stepQueueEvents.removeAllListeners();
    await closeQueues();
    logger.info('Workflow orchestrator shut down');
  }
}

export const workflowOrchestrator = new WorkflowOrchestrator();
