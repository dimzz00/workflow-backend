import { StepStatus } from '@prisma/client';
export interface DagNode {
    id: string;
    type: string;
    label: string;
    config: Record<string, unknown>;
    dependencies: string[];
    position?: {
        x: number;
        y: number;
    };
    metadata?: Record<string, unknown>;
}
export interface DagEdge {
    from: string;
    to: string;
}
export interface Dag {
    nodes: Map<string, DagNode>;
    edges: DagEdge[];
}
export interface ExecutionLevel {
    level: number;
    nodeIds: string[];
}
export interface TopologicalSortResult {
    sorted: string[];
    levels: ExecutionLevel[];
}
export interface ValidationError {
    type: 'cycle' | 'missing_dependency' | 'unreachable_node' | 'no_entry_point';
    message: string;
    nodeIds?: string[];
}
export interface ValidationResult {
    valid: boolean;
    errors: ValidationError[];
}
export interface StepOutput {
    stepId: string;
    output: Record<string, unknown>;
    status: StepStatus;
    error?: string;
    durationMs?: number;
    attempt?: number;
}
export interface WorkflowExecutionContext {
    executionId: string;
    workflowId: string;
    tenantId: string;
    triggerType: string;
    input: Record<string, unknown>;
    stepResults: Map<string, StepOutput>;
    startedAt: Date;
    config: {
        timeout: number;
        retries: number;
        retryDelay: number;
        concurrency: number;
    };
}
export interface StepHandlerParams {
    step: DagNode;
    context: WorkflowExecutionContext;
    logger: Record<string, unknown>;
}
export type StepHandler = (params: StepHandlerParams) => Promise<Record<string, unknown>>;
export interface StepHandlerRegistry {
    [key: string]: StepHandler;
}
export declare const DEFAULT_WORKFLOW_CONFIG: {
    timeout: number;
    retries: number;
    retryDelay: number;
    concurrency: number;
};
export declare const EXECUTION_QUEUE_NAME = "workflow-executions";
export declare const STEP_QUEUE_NAME = "workflow-steps";
//# sourceMappingURL=types.d.ts.map