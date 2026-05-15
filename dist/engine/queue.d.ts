import { Queue, QueueEvents } from 'bullmq';
export declare const stepQueue: Queue<any, any, string, any, any, string>;
export declare const executionQueue: Queue<any, any, string, any, any, string>;
export declare const stepQueueEvents: QueueEvents;
export declare const executionQueueEvents: QueueEvents;
export declare function closeQueues(): Promise<void>;
//# sourceMappingURL=queue.d.ts.map