import { DagNode, WorkflowExecutionContext, StepOutput } from './types';
export declare function resolveStepInput(step: DagNode, context: WorkflowExecutionContext): Record<string, unknown>;
export declare function aggregateOutputs(context: WorkflowExecutionContext): Record<string, unknown>;
export declare function getStepOutput(context: WorkflowExecutionContext, stepId: string): StepOutput | undefined;
export declare function allStepsCompleted(context: WorkflowExecutionContext): boolean;
export declare function allStepsSucceeded(context: WorkflowExecutionContext): boolean;
export declare function getFailedSteps(context: WorkflowExecutionContext): StepOutput[];
export declare function createExecutionContext(params: {
    executionId: string;
    workflowId: string;
    tenantId: string;
    triggerType: string;
    input: Record<string, unknown>;
    config?: Partial<WorkflowExecutionContext['config']>;
}): WorkflowExecutionContext;
//# sourceMappingURL=context.d.ts.map