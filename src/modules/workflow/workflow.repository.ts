import { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import type { WorkflowListFilter } from './workflow.types';

const workflowInclude = {
  steps: { orderBy: { createdAt: 'asc' as const } },
} as const;

export const workflowRepository = {
  async create(data: Prisma.WorkflowCreateInput) {
    return prisma.workflow.create({ data, include: workflowInclude });
  },

  async findById(id: string) {
    return prisma.workflow.findUnique({
      where: { id },
      include: {
        ...workflowInclude,
        versions: { orderBy: { version: 'desc' }, take: 10 },
      },
    });
  },

  async findByTenant(filter: WorkflowListFilter) {
    const where: Prisma.WorkflowWhereInput = { tenantId: filter.tenantId };
    if (filter.status) where.status = filter.status;

    const [workflows, total] = await Promise.all([
      prisma.workflow.findMany({
        where,
        include: { _count: { select: { steps: true } } },
        orderBy: { updatedAt: 'desc' },
        skip: (filter.page - 1) * filter.limit,
        take: filter.limit,
      }),
      prisma.workflow.count({ where }),
    ]);

    return {
      data: workflows,
      total,
      page: filter.page,
      limit: filter.limit,
      totalPages: Math.ceil(total / filter.limit),
    };
  },

  async update(id: string, data: Prisma.WorkflowUpdateInput) {
    return prisma.workflow.update({
      where: { id },
      data,
      include: workflowInclude,
    });
  },

  async delete(id: string) {
    return prisma.workflow.delete({ where: { id } });
  },

  async addStep(workflowId: string, data: {
    type: string;
    label: string;
    config?: Prisma.InputJsonValue;
    position?: Prisma.InputJsonValue;
    dependencies?: Prisma.InputJsonValue;
    metadata?: Prisma.InputJsonValue;
  }) {
    const createData: Record<string, unknown> = {
      workflowId,
      type: data.type,
      label: data.label,
      config: (data.config ?? {}) as Prisma.InputJsonValue,
      position: (data.position ?? { x: 0, y: 0 }) as Prisma.InputJsonValue,
      dependencies: (data.dependencies ?? []) as Prisma.InputJsonValue,
    };
    if (data.metadata !== undefined) {
      createData.metadata = data.metadata;
    }
    return prisma.workflowStep.create({ data: createData as any });
  },

  async updateStep(stepId: string, data: Prisma.WorkflowStepUpdateInput) {
    return prisma.workflowStep.update({
      where: { id: stepId },
      data,
    });
  },

  async deleteStep(stepId: string) {
    return prisma.workflowStep.delete({ where: { id: stepId } });
  },

  async getStep(stepId: string) {
    return prisma.workflowStep.findUnique({ where: { id: stepId } });
  },

  async listSteps(workflowId: string) {
    return prisma.workflowStep.findMany({
      where: { workflowId },
      orderBy: { createdAt: 'asc' },
    });
  },

  async createVersion(workflowId: string, data: {
    version: number;
    snapshot: Prisma.InputJsonValue;
    createdBy: string;
  }) {
    return prisma.workflowVersion.create({
      data: {
        workflowId,
        version: data.version,
        snapshot: data.snapshot,
        createdBy: data.createdBy,
      },
    });
  },

  async listVersions(workflowId: string) {
    return prisma.workflowVersion.findMany({
      where: { workflowId },
      orderBy: { version: 'desc' },
    });
  },

  async getVersion(versionId: string) {
    return prisma.workflowVersion.findUnique({ where: { id: versionId } });
  },

  async getLatestVersion(workflowId: string) {
    return prisma.workflowVersion.findFirst({
      where: { workflowId },
      orderBy: { version: 'desc' },
    });
  },
};
