import { Prisma } from '@prisma/client';
import { executionRepository } from './execution.repository';
import { workflowOrchestrator } from '../../engine/orchestrator';
import { NotFoundError, ValidationError } from '../../shared/errors';
import { prisma } from '../../lib/prisma';
import { logger } from '../../shared/logger';
import type {
  CreateExecutionInput,
  ExecutionFilter,
  ExecutionResponse,
  StepExecutionResponse,
  RetryExecutionInput,
} from './execution.types';

function toExecutionResponse(execution: any): ExecutionResponse {
  return {
    id: execution.id,
    workflowId: execution.workflowId,
    tenantId: execution.tenantId,
    status: execution.status,
    triggerType: execution.triggerType,
    input: execution.input as Record<string, unknown>,
    output: execution.output as Record<string, unknown> | null,
    error: execution.error,
    startedAt: execution.startedAt?.toISOString() ?? null,
    completedAt: execution.completedAt?.toISOString() ?? null,
    durationMs: execution.durationMs,
    retryOf: execution.retryOf ?? null,
    createdById: execution.createdById,
    createdAt: execution.createdAt.toISOString(),
    updatedAt: execution.updatedAt.toISOString(),
    workflow: execution.workflow ?? undefined,
    stepExecutions: execution.stepExecutions?.map(toStepExecutionResponse),
  };
}

function toStepExecutionResponse(se: any): StepExecutionResponse {
  return {
    id: se.id,
    executionId: se.executionId,
    stepId: se.stepId,
    status: se.status,
    input: se.input as Record<string, unknown> | null,
    output: se.output as Record<string, unknown> | null,
    error: se.error,
    attempt: se.attempt,
    maxAttempts: se.maxAttempts,
    startedAt: se.startedAt?.toISOString() ?? null,
    completedAt: se.completedAt?.toISOString() ?? null,
    durationMs: se.durationMs,
    step: se.step ?? undefined,
  };
}

export const executionService = {
  async trigger(
    input: CreateExecutionInput & { tenantId: string },
  ): Promise<ExecutionResponse> {
    const workflow = await prisma.workflow.findUnique({
      where: { id: input.workflowId },
      include: {
        steps: { orderBy: { createdAt: 'asc' } },
      },
    });

    if (!workflow) {
      throw new NotFoundError('Workflow not found');
    }

    if (workflow.tenantId !== input.tenantId) {
      throw new NotFoundError('Workflow not found');
    }

    if (workflow.status !== 'active') {
      throw new ValidationError('Workflow is not active');
    }

    const config = workflow.config as {
      timeout?: number;
      retries?: number;
      retryDelay?: number;
      concurrency?: number;
    };

    const dagNodes = workflow.steps.map((step) => ({
      id: step.id,
      type: step.type,
      label: step.label,
      config: step.config as Record<string, unknown>,
      dependencies: step.dependencies as string[],
      position: step.position as { x: number; y: number } | undefined,
      metadata: step.metadata as Record<string, unknown> | undefined,
    }));

    const stepExecutionData = workflow.steps.map(
      (step) => ({
        stepId: step.id,
        maxAttempts: config.retries ?? 3,
      }),
    );

    const execution = await executionRepository.create(
      {
        workflow: { connect: { id: input.workflowId } },
        tenant: { connect: { id: input.tenantId } },
        createdBy: { connect: { id: input.createdById } },
        triggerType: input.triggerType,
        input: input.input as Prisma.InputJsonValue,
        status: 'pending',
        startedAt: new Date(),
      },
      stepExecutionData,
    );

    if (!execution) {
      throw new ValidationError('Failed to create execution');
    }

    logger.info(
      { executionId: execution.id, workflowId: input.workflowId },
      'Execution created, starting DAG orchestration',
    );

    await workflowOrchestrator.startExecution({
      executionId: execution.id,
      workflowId: input.workflowId,
      tenantId: input.tenantId,
      triggerType: input.triggerType,
      steps: dagNodes,
      input: input.input,
      config: {
        timeout: config.timeout ?? 300_000,
        retries: config.retries ?? 3,
        retryDelay: config.retryDelay ?? 1_000,
        concurrency: config.concurrency ?? 1,
      },
    });

    return toExecutionResponse(execution);
  },

  async getExecution(
    id: string,
    tenantId: string,
  ): Promise<ExecutionResponse> {
    const execution = await executionRepository.findById(id);

    if (!execution) {
      throw new NotFoundError('Execution not found');
    }

    if (execution.tenantId !== tenantId) {
      throw new NotFoundError('Execution not found');
    }

    return toExecutionResponse(execution);
  },

  async listExecutions(
    filter: ExecutionFilter,
  ): Promise<{
    data: ExecutionResponse[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const result = await executionRepository.findByTenant(filter);
    return {
      ...result,
      data: result.data.map(toExecutionResponse),
    };
  },

  async cancelExecution(
    id: string,
    tenantId: string,
  ): Promise<ExecutionResponse> {
    const execution = await executionRepository.findById(id);

    if (!execution) {
      throw new NotFoundError('Execution not found');
    }

    if (execution.tenantId !== tenantId) {
      throw new NotFoundError('Execution not found');
    }

    if (execution.status === 'completed' || execution.status === 'cancelled') {
      throw new ValidationError(
        `Cannot cancel execution in "${execution.status}" status`,
      );
    }

    const cancelled = await executionRepository.cancelExecution(id);

    await workflowOrchestrator.cancelExecution(id);

    logger.info({ executionId: id }, 'Execution cancelled');

    return toExecutionResponse(cancelled);
  },

  async getStepExecutions(
    executionId: string,
    tenantId: string,
  ): Promise<StepExecutionResponse[]> {
    const ownerTenantId = await executionRepository.findTenantId(executionId);

    if (!ownerTenantId || ownerTenantId !== tenantId) {
      throw new NotFoundError('Execution not found');
    }

    const steps = await executionRepository.listStepExecutions(executionId);
    return steps.map(toStepExecutionResponse);
  },

  async retryExecution(
    input: RetryExecutionInput,
  ): Promise<ExecutionResponse> {
    const original = await executionRepository.findById(input.executionId);

    if (!original) {
      throw new NotFoundError('Execution not found');
    }

    if (original.tenantId !== input.tenantId) {
      throw new NotFoundError('Execution not found');
    }

    if (original.status !== 'failed') {
      throw new ValidationError(
        `Cannot retry execution in "${original.status}" status. Only failed executions can be retried.`,
      );
    }

    const workflow = await prisma.workflow.findUnique({
      where: { id: original.workflowId },
      include: {
        steps: { orderBy: { createdAt: 'asc' } },
      },
    });

    if (!workflow) {
      throw new NotFoundError('Workflow not found');
    }

    if (workflow.status !== 'active') {
      throw new ValidationError('Workflow is not active');
    }

    const config = workflow.config as {
      timeout?: number;
      retries?: number;
      retryDelay?: number;
      concurrency?: number;
    };

    const dagNodes = workflow.steps.map((step) => ({
      id: step.id,
      type: step.type,
      label: step.label,
      config: step.config as Record<string, unknown>,
      dependencies: step.dependencies as string[],
      position: step.position as { x: number; y: number } | undefined,
      metadata: step.metadata as Record<string, unknown> | undefined,
    }));

    const stepExecutionData = workflow.steps.map((step) => ({
      stepId: step.id,
      maxAttempts: config.retries ?? 3,
    }));

    const execution = await executionRepository.create(
      {
        workflow: { connect: { id: original.workflowId } },
        tenant: { connect: { id: input.tenantId } },
        createdBy: { connect: { id: input.createdById } },
        triggerType: original.triggerType,
        input: original.input as Prisma.InputJsonValue,
        status: 'pending',
        retryExecution: { connect: { id: original.id } },
        startedAt: new Date(),
      },
      stepExecutionData,
    );

    if (!execution) {
      throw new ValidationError('Failed to create retry execution');
    }

    logger.info(
      { executionId: execution.id, originalId: original.id, workflowId: original.workflowId },
      'Retry execution created, starting DAG orchestration',
    );

    await workflowOrchestrator.startExecution({
      executionId: execution.id,
      workflowId: original.workflowId,
      tenantId: input.tenantId,
      triggerType: original.triggerType,
      steps: dagNodes,
      input: original.input as Record<string, unknown>,
      config: {
        timeout: config.timeout ?? 300_000,
        retries: config.retries ?? 3,
        retryDelay: config.retryDelay ?? 1_000,
        concurrency: config.concurrency ?? 1,
      },
    });

    return toExecutionResponse(execution);
  },

  async getExecutionLogs(
    executionId: string,
    tenantId: string,
    options: { limit: number; cursor?: string },
  ) {
    const ownerTenantId = await executionRepository.findTenantId(executionId);

    if (!ownerTenantId || ownerTenantId !== tenantId) {
      throw new NotFoundError('Execution not found');
    }

    return executionRepository.listLogs(executionId, {
      limit: options.limit,
      cursor: options.cursor ? new Date(options.cursor) : undefined,
    });
  },
};
