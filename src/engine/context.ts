import { DagNode, WorkflowExecutionContext, StepOutput } from './types';

export function resolveStepInput(
  step: DagNode,
  context: WorkflowExecutionContext,
): Record<string, unknown> {
  const input: Record<string, unknown> = {};

  if (step.dependencies.length === 0) {
    return { ...context.input, ...step.config };
  }

  const depOutputs: Record<string, Record<string, unknown>> = {};
  for (const depId of step.dependencies) {
    const result = context.stepResults.get(depId);
    if (result && result.status === 'completed') {
      depOutputs[depId] = result.output;
    }
  }

  input.$dependencies = depOutputs;
  input.$trigger = { ...context.input };

  const mergedOutputs: Record<string, unknown> = {};
  for (const depOutput of Object.values(depOutputs)) {
    Object.assign(mergedOutputs, depOutput);
  }
  input.$previous = mergedOutputs;

  return { ...input, ...step.config };
}

export function aggregateOutputs(
  context: WorkflowExecutionContext,
): Record<string, unknown> {
  const aggregated: Record<string, Record<string, unknown>> = {};

  for (const [stepId, output] of context.stepResults) {
    aggregated[stepId] = {
      status: output.status,
      output: output.output,
      error: output.error,
      durationMs: output.durationMs,
    };
  }

  return aggregated;
}

export function getStepOutput(
  context: WorkflowExecutionContext,
  stepId: string,
): StepOutput | undefined {
  return context.stepResults.get(stepId);
}

export function allStepsCompleted(context: WorkflowExecutionContext): boolean {
  for (const [, output] of context.stepResults) {
    if (output.status === 'pending' || output.status === 'running') {
      return false;
    }
  }
  return true;
}

export function allStepsSucceeded(context: WorkflowExecutionContext): boolean {
  for (const [, output] of context.stepResults) {
    if (output.status === 'failed') {
      return false;
    }
  }
  return allStepsCompleted(context);
}

export function getFailedSteps(
  context: WorkflowExecutionContext,
): StepOutput[] {
  const failed: StepOutput[] = [];
  for (const [, output] of context.stepResults) {
    if (output.status === 'failed') {
      failed.push(output);
    }
  }
  return failed;
}

export function createExecutionContext(params: {
  executionId: string;
  workflowId: string;
  tenantId: string;
  triggerType: string;
  input: Record<string, unknown>;
  config?: Partial<WorkflowExecutionContext['config']>;
}): WorkflowExecutionContext {
  return {
    executionId: params.executionId,
    workflowId: params.workflowId,
    tenantId: params.tenantId,
    triggerType: params.triggerType,
    input: params.input,
    stepResults: new Map(),
    startedAt: new Date(),
    config: {
      timeout: params.config?.timeout ?? 300_000,
      retries: params.config?.retries ?? 3,
      retryDelay: params.config?.retryDelay ?? 1_000,
      concurrency: params.config?.concurrency ?? 1,
    },
  };
}
