import { prisma } from '../../lib/prisma';

export const metricsRepository = {
  async countByStatus(tenantId: string) {
    const counts = await prisma.execution.groupBy({
      by: ['status'],
      where: { tenantId },
      _count: { id: true },
    });

    const byStatus: Record<string, number> = {
      pending: 0,
      running: 0,
      completed: 0,
      failed: 0,
      cancelled: 0,
    };

    for (const row of counts) {
      byStatus[row.status] = row._count.id;
    }

    return byStatus as {
      pending: number;
      running: number;
      completed: number;
      failed: number;
      cancelled: number;
    };
  },

  async countFailedToday(tenantId: string): Promise<number> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return prisma.execution.count({
      where: {
        tenantId,
        status: 'failed',
        completedAt: { gte: today },
      },
    });
  },

  async getDurationStats(tenantId: string) {
    const result = await prisma.execution.aggregate({
      where: {
        tenantId,
        status: 'completed',
        durationMs: { not: null },
      },
      _avg: { durationMs: true },
      _min: { durationMs: true },
      _max: { durationMs: true },
      _count: { durationMs: true },
    });

    if (result._count.durationMs === 0) {
      return { avg: 0, min: 0, max: 0 };
    }

    return {
      avg: Math.round(result._avg.durationMs ?? 0),
      min: result._min.durationMs ?? 0,
      max: result._max.durationMs ?? 0,
    };
  },

  async countActiveWorkflows(tenantId: string): Promise<number> {
    return prisma.workflow.count({
      where: { tenantId, status: 'active' },
    });
  },

  async countWorkflowsByStatus(tenantId: string) {
    const counts = await prisma.workflow.groupBy({
      by: ['status'],
      where: { tenantId },
      _count: { id: true },
    });

    const byStatus: Record<string, number> = {
      draft: 0,
      active: 0,
      inactive: 0,
    };

    for (const row of counts) {
      byStatus[row.status] = row._count.id;
    }

    return {
      total: byStatus.draft + byStatus.active + byStatus.inactive,
      active: byStatus.active,
      draft: byStatus.draft,
      inactive: byStatus.inactive,
    };
  },

  async getRecentFailures(tenantId: string, limit = 10) {
    return prisma.execution.findMany({
      where: {
        tenantId,
        status: 'failed',
        error: { not: null },
      },
      include: {
        workflow: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  },
};
