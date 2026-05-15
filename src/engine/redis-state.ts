import type Redis from 'ioredis';
import type { StepOutput } from './types';

export const EXEC_STATE_PREFIX = 'wf:exec:';
export const EXEC_COMPLETED_PREFIX = 'wf:completed:';
export const EXEC_JOBS_PREFIX = 'wf:jobs:';
export const EXEC_REDIS_TTL_SEC = 72 * 60 * 60;

export function executionJobId(executionId: string, stepId: string): string {
  return `${executionId}:${stepId}`;
}

export async function markStepCompleted(
  redis: Redis,
  executionId: string,
  stepId: string,
  output: StepOutput,
): Promise<void> {
  await redis
    .pipeline()
    .sadd(`${EXEC_COMPLETED_PREFIX}${executionId}`, stepId)
    .hset(`${EXEC_STATE_PREFIX}${executionId}`, stepId, JSON.stringify(output))
    .exec();
  await touchExecutionRedisKeys(redis, executionId);
}

export async function touchExecutionRedisKeys(
  redis: Redis,
  executionId: string,
): Promise<void> {
  await redis
    .pipeline()
    .expire(`${EXEC_STATE_PREFIX}${executionId}`, EXEC_REDIS_TTL_SEC)
    .expire(`${EXEC_COMPLETED_PREFIX}${executionId}`, EXEC_REDIS_TTL_SEC)
    .expire(`${EXEC_JOBS_PREFIX}${executionId}`, EXEC_REDIS_TTL_SEC)
    .exec();
}

export async function trackExecutionJob(
  redis: Redis,
  executionId: string,
  jobId: string,
): Promise<void> {
  await redis
    .pipeline()
    .sadd(`${EXEC_JOBS_PREFIX}${executionId}`, jobId)
    .exec();
  await touchExecutionRedisKeys(redis, executionId);
}

export async function cleanupExecutionRedis(
  redis: Redis,
  executionId: string,
): Promise<void> {
  await redis.del(
    `${EXEC_STATE_PREFIX}${executionId}`,
    `${EXEC_COMPLETED_PREFIX}${executionId}`,
    `${EXEC_JOBS_PREFIX}${executionId}`,
  );
}
