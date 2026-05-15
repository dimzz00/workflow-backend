import { DagNode, WorkflowExecutionContext, StepOutput, StepHandlerRegistry } from './types';
export declare class WorkflowExecutor {
    private readonly handlerRegistry;
    constructor(handlerRegistry?: StepHandlerRegistry);
    executeWorkflow(params: {
        executionId: string;
        workflowId: string;
        tenantId: string;
        triggerType: string;
        steps: DagNode[];
        input: Record<string, unknown>;
        config?: Partial<WorkflowExecutionContext['config']>;
    }): Promise<{
        context: WorkflowExecutionContext;
        errors: string[];
    }>;
    executeStep(step: DagNode, context: WorkflowExecutionContext): Promise<StepOutput>;
    enqueueDownstreamSteps(completedStepId: string, allSteps: DagNode[], completedStepIds: Set<string>, context: WorkflowExecutionContext): Promise<void>;
}
export declare const workflowExecutor: WorkflowExecutor;
//# sourceMappingURL=executor.d.ts.map