import { Queue, QueueEvents } from 'bullmq';
import IORedis from 'ioredis';
import { env } from '../config';
import { logger } from '../shared/logger';

const SCHEDULER_QUEUE_NAME = 'workflow-scheduler';

const connection = new IORedis(env.REDIS_URL, {
  maxRetriesPerRequest: null,
  enableOfflineQueue: false,
});

export const schedulerQueue = new Queue(SCHEDULER_QUEUE_NAME, {
  connection,
  defaultJobOptions: {
    removeOnComplete: { age: 24 * 60 * 60 },
    removeOnFail: { age: 7 * 24 * 60 * 60 },
  },
});

export const schedulerQueueEvents = new QueueEvents(SCHEDULER_QUEUE_NAME, {
  connection,
});

export const scheduler = {
  async scheduleWorkflow(params: {
    workflowId: string;
    tenantId: string;
    cron: string;
    input?: Record<string, unknown>;
    createdById: string;
  }): Promise<string | undefined> {
    const existingJobs = await schedulerQueue.getRepeatableJobs();
    const existing = existingJobs.find(
      (j) => j.name === `scheduled:${params.workflowId}`,
    );

    if (existing) {
      await schedulerQueue.removeRepeatableByKey(existing.key);
    }

    const job = await schedulerQueue.add(
      `scheduled:${params.workflowId}`,
      {
        workflowId: params.workflowId,
        tenantId: params.tenantId,
        input: params.input ?? {},
        createdById: params.createdById,
      },
      {
        repeat: {
          pattern: params.cron,
        },
        removeOnComplete: { age: 24 * 60 * 60 },
        removeOnFail: { age: 7 * 24 * 60 * 60 },
      },
    );

    logger.info(
      { workflowId: params.workflowId, cron: params.cron, jobId: job.id },
      'Workflow scheduled',
    );

    return job.id ?? undefined;
  },

  async unscheduleWorkflow(workflowId: string): Promise<void> {
    const jobs = await schedulerQueue.getRepeatableJobs();
    const target = jobs.find((j) => j.name === `scheduled:${workflowId}`);

    if (target) {
      await schedulerQueue.removeRepeatableByKey(target.key);
      logger.info({ workflowId }, 'Workflow unscheduled');
    }
  },

  async listScheduledWorkflows() {
    const jobs = await schedulerQueue.getRepeatableJobs();
    return jobs
      .filter((j) => j.name.startsWith('scheduled:'))
      .map((j) => ({
        workflowId: j.name.replace('scheduled:', ''),
        cron: j.pattern ?? '',
        jobId: j.key,
        nextRun: j.next,
      }));
  },
};
