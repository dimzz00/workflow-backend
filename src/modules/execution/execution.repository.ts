import { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import type { ExecutionFilter } from './execution.types';

type StepExecutionInput = Omit<Prisma.StepExecutionCreateManyInput, 'executionId'>;

const executionInclude = {
  workflow: { select: { id: true, name: true } },
} as const;

const stepExecutionInclude = {
  step: { select: { id: true, label: true, type: true } },
} as const;

export const executionRepository = {
  async create(
    data: Prisma.ExecutionCreateInput,
    stepExecutions?: StepExecutionInput[],
  ) {
    return prisma.$transaction(async (tx) => {
      const execution = await tx.execution.create({ data });

      if (stepExecutions && stepExecutions.length > 0) {
        await tx.stepExecution.createMany({
          data: stepExecutions.map((se) => ({
            ...se,
            executionId: execution.id,
          })),
        });
      }

      return tx.execution.findUnique({
        where: { id: execution.id },
        include: executionInclude,
      });
    });
  },

  async findById(id: string) {
    return prisma.execution.findUnique({
      where: { id },
      include: {
        ...executionInclude,
        stepExecutions: { include: stepExecutionInclude },
      },
    });
  },

  async findByTenant(filter: ExecutionFilter) {
    const where: Prisma.ExecutionWhereInput = { tenantId: filter.tenantId };

    if (filter.workflowId) where.workflowId = filter.workflowId;
    if (filter.status) where.status = filter.status;

    const [executions, total] = await Promise.all([
      prisma.execution.findMany({
        where,
        include: executionInclude,
        orderBy: { createdAt: 'desc' },
        skip: (filter.page - 1) * filter.limit,
        take: filter.limit,
      }),
      prisma.execution.count({ where }),
    ]);

    return {
      data: executions,
      total,
      page: filter.page,
      limit: filter.limit,
      totalPages: Math.ceil(total / filter.limit),
    };
  },

  async findByWorkflow(workflowId: string) {
    return prisma.execution.findMany({
      where: { workflowId },
      include: executionInclude,
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  },

  async updateStatus(
    id: string,
    status: Prisma.ExecutionUpdateInput['status'],
    extra?: {
      output?: Prisma.InputJsonValue;
      error?: string;
      startedAt?: Date;
      completedAt?: Date;
      durationMs?: number;
    },
  ) {
    return prisma.execution.update({
      where: { id },
      data: { status, ...extra },
      include: executionInclude,
    });
  },

  async createStepExecution(data: {
    executionId: string;
    stepId: string;
    input?: Prisma.InputJsonValue;
    maxAttempts?: number;
  }) {
    return prisma.stepExecution.create({
      data: {
        executionId: data.executionId,
        stepId: data.stepId,
        input: data.input ?? Prisma.JsonNull,
        maxAttempts: data.maxAttempts ?? 3,
      },
    });
  },

  async updateStepExecution(
    id: string,
    data: {
      status?: 'pending' | 'running' | 'completed' | 'failed' | 'skipped';
      output?: Prisma.InputJsonValue;
      error?: string;
      attempt?: number;
      startedAt?: Date;
      completedAt?: Date;
      durationMs?: number;
    },
  ) {
    return prisma.stepExecution.update({
      where: { id },
      data,
      include: stepExecutionInclude,
    });
  },

  async findStepExecutionByExecutionAndStep(
    executionId: string,
    stepId: string,
  ) {
    return prisma.stepExecution.findUnique({
      where: { executionId_stepId: { executionId, stepId } },
    });
  },

  async findTenantId(executionId: string): Promise<string | null> {
    const row = await prisma.execution.findUnique({
      where: { id: executionId },
      select: { tenantId: true },
    });
    return row?.tenantId ?? null;
  },

  async listStepExecutions(executionId: string) {
    return prisma.stepExecution.findMany({
      where: { executionId },
      include: stepExecutionInclude,
      orderBy: { createdAt: 'asc' },
    });
  },

  async createLog(data: {
    executionId: string;
    stepId?: string;
    level?: string;
    message: string;
    metadata?: Prisma.InputJsonValue;
  }) {
    return prisma.executionLog.create({ data });
  },

  async listLogs(
    executionId: string,
    options: { limit: number; cursor?: Date },
  ) {
    return prisma.executionLog.findMany({
      where: {
        executionId,
        ...(options.cursor
          ? { timestamp: { gt: options.cursor } }
          : {}),
      },
      orderBy: { timestamp: 'asc' },
      take: options.limit,
    });
  },

  async cancelExecution(id: string) {
    return prisma.execution.update({
      where: { id },
      data: {
        status: 'cancelled',
        completedAt: new Date(),
      },
      include: executionInclude,
    });
  },

  async countRunning(tenantId: string): Promise<number> {
    return prisma.execution.count({
      where: { tenantId, status: { in: ['pending', 'running'] } },
    });
  },
};
