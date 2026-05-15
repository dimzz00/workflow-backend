import { Queue, QueueEvents } from 'bullmq';
import IORedis from 'ioredis';
import { env } from '../config';
import { STEP_QUEUE_NAME, EXECUTION_QUEUE_NAME } from './types';

const createConnection = () =>
  new IORedis(env.REDIS_URL, {
    maxRetriesPerRequest: null,
    enableOfflineQueue: false,
  });

export const stepQueue = new Queue(STEP_QUEUE_NAME, {
  connection: createConnection(),
  defaultJobOptions: {
    removeOnComplete: {
      age: 24 * 60 * 60,
      count: 1000,
    },
    removeOnFail: {
      age: 7 * 24 * 60 * 60,
      count: 5000,
    },
  },
});

export const executionQueue = new Queue(EXECUTION_QUEUE_NAME, {
  connection: createConnection(),
  defaultJobOptions: {
    removeOnComplete: {
      age: 7 * 24 * 60 * 60,
    },
    removeOnFail: {
      age: 30 * 24 * 60 * 60,
    },
  },
});

export const stepQueueEvents = new QueueEvents(STEP_QUEUE_NAME, {
  connection: createConnection(),
});

export const executionQueueEvents = new QueueEvents(EXECUTION_QUEUE_NAME, {
  connection: createConnection(),
});

export async function closeQueues(): Promise<void> {
  await Promise.all([
    stepQueue.close(),
    executionQueue.close(),
    stepQueueEvents.close(),
    executionQueueEvents.close(),
  ]);
}
