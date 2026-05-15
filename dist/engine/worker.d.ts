import { Worker } from 'bullmq';
import type { DagNode, WorkflowExecutionContext } from './types';
interface StepJobData {
    executionId: string;
    workflowId: string;
    tenantId: string;
    step: DagNode;
    input: Record<string, unknown>;
    config: WorkflowExecutionContext['config'];
    triggerType: string;
    triggerInput: Record<string, unknown>;
    allSteps?: DagNode[];
}
export declare const stepWorker: Worker<StepJobData, any, string>;
export declare function closeWorker(): Promise<void>;
export {};
//# sourceMappingURL=worker.d.ts.map