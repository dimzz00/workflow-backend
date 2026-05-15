import { redis } from '../../lib/redis';
import { metricsRepository } from './metrics.repository';
import type { ExecutionStats, WorkflowStats } from './metrics.types';

const EXECUTION_STATS_TTL_SEC = 30;
const WORKFLOW_STATS_TTL_SEC = 60;

function executionStatsCacheKey(tenantId: string): string {
  return `metrics:executions:${tenantId}`;
}

function workflowStatsCacheKey(tenantId: string): string {
  return `metrics:workflows:${tenantId}`;
}

export const metricsService = {
  async getExecutionStats(tenantId: string): Promise<ExecutionStats> {
    const cacheKey = executionStatsCacheKey(tenantId);

    try {
      const cached = await redis.get(cacheKey);
      if (cached) {
        return JSON.parse(cached) as ExecutionStats;
      }
    } catch {
      // Cache miss or Redis unavailable — compute from DB
    }

    const [byStatus, failedToday, durations, activeWorkflows, recentFailures] =
      await Promise.all([
        metricsRepository.countByStatus(tenantId),
        metricsRepository.countFailedToday(tenantId),
        metricsRepository.getDurationStats(tenantId),
        metricsRepository.countActiveWorkflows(tenantId),
        metricsRepository.getRecentFailures(tenantId),
      ]);

    const totalExecutions =
      byStatus.pending +
      byStatus.running +
      byStatus.completed +
      byStatus.failed +
      byStatus.cancelled;

    const completed = byStatus.completed;
    const totalFinished = byStatus.completed + byStatus.failed;
    const successRate =
      totalFinished > 0 ? Math.round((completed / totalFinished) * 100) : 0;

    const result: ExecutionStats = {
      totalExecutions,
      byStatus,
      successRate,
      failedToday,
      avgDuration: durations.avg,
      minDuration: durations.min,
      maxDuration: durations.max,
      activeWorkflows,
      recentFailures: recentFailures.map((r) => ({
        id: r.id,
        workflowName: r.workflow?.name ?? 'Unknown',
        error: r.error ?? 'Unknown error',
        failedAt: r.createdAt.toISOString(),
        durationMs: r.durationMs,
      })),
    };

    try {
      await redis.setex(cacheKey, EXECUTION_STATS_TTL_SEC, JSON.stringify(result));
    } catch {
      // Non-fatal
    }

    return result;
  },

  async getWorkflowStats(tenantId: string): Promise<WorkflowStats> {
    const cacheKey = workflowStatsCacheKey(tenantId);

    try {
      const cached = await redis.get(cacheKey);
      if (cached) {
        return JSON.parse(cached) as WorkflowStats;
      }
    } catch {
      // Fall through
    }

    const result = await metricsRepository.countWorkflowsByStatus(tenantId);

    try {
      await redis.setex(cacheKey, WORKFLOW_STATS_TTL_SEC, JSON.stringify(result));
    } catch {
      // Non-fatal
    }

    return result;
  },
};
