import { DagNode, WorkflowExecutionContext, StepOutput, StepHandlerRegistry } from './types';
import { validateDag } from './validation';
import { computeLevels, areDependenciesMet } from './topology';
import { resolveStepInput, createExecutionContext } from './context';
import { createDefaultRegistry } from './handlers';
import { stepQueue } from './queue';

export class WorkflowExecutor {
  private readonly handlerRegistry: StepHandlerRegistry;

  constructor(handlerRegistry?: StepHandlerRegistry) {
    this.handlerRegistry = handlerRegistry ?? createDefaultRegistry();
  }

  async executeWorkflow(params: {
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
  }> {
    const validationResult = validateDag(params.steps);

    if (!validationResult.valid) {
      return {
        context: createExecutionContext({
          executionId: params.executionId,
          workflowId: params.workflowId,
          tenantId: params.tenantId,
          triggerType: params.triggerType,
          input: params.input,
          config: params.config,
        }),
        errors: validationResult.errors.map((e) => e.message),
      };
    }

    const { levels } = computeLevels(params.steps);
    const context = createExecutionContext({
      executionId: params.executionId,
      workflowId: params.workflowId,
      tenantId: params.tenantId,
      triggerType: params.triggerType,
      input: params.input,
      config: params.config,
    });

    if (levels.length === 0) {
      return { context, errors: ['No executable steps found'] };
    }

    const initialSteps = levels[0]?.nodeIds ?? [];
    const initialNodes = params.steps.filter((s) => initialSteps.includes(s.id));

    for (const node of initialNodes) {
      await stepQueue.add('step-execution', {
        executionId: params.executionId,
        workflowId: params.workflowId,
        tenantId: params.tenantId,
        step: node,
        input: resolveStepInput(node, context),
        config: context.config,
        triggerType: params.triggerType,
        triggerInput: params.input,
      }, {
        attempts: context.config.retries + 1,
        backoff: {
          type: 'exponential',
          delay: context.config.retryDelay,
        },
      });
    }

    return { context, errors: [] };
  }

  async executeStep(
    step: DagNode,
    context: WorkflowExecutionContext,
  ): Promise<StepOutput> {
    const handler = this.handlerRegistry[step.type];
    if (!handler) {
      return {
        stepId: step.id,
        output: {},
        status: 'failed',
        error: `No handler registered for step type "${step.type}"`,
        durationMs: 0,
      };
    }

    const startTime = Date.now();
    const stepTimeout = (step.config?.timeout as number) ?? context.config.timeout;

    try {
      const output = await Promise.race([
        handler({
          step,
          context,
          logger: {},
        }),
        new Promise<never>((_, reject) =>
          setTimeout(
            () => reject(new Error(`Step "${step.label}" timed out after ${stepTimeout}ms`)),
            stepTimeout,
          ),
        ),
      ]);

      const durationMs = Date.now() - startTime;

      const result: StepOutput = {
        stepId: step.id,
        output: output ?? {},
        status: 'completed',
        durationMs,
      };

      context.stepResults.set(step.id, result);
      return result;
    } catch (error) {
      const durationMs = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : String(error);

      const result: StepOutput = {
        stepId: step.id,
        output: {},
        status: 'failed',
        error: errorMessage,
        durationMs,
      };

      context.stepResults.set(step.id, result);
      return result;
    }
  }

  async enqueueDownstreamSteps(
    completedStepId: string,
    allSteps: DagNode[],
    completedStepIds: Set<string>,
    context: WorkflowExecutionContext,
  ): Promise<void> {
    const downstreamNodes = allSteps.filter((n) =>
      n.dependencies.includes(completedStepId),
    );

    for (const node of downstreamNodes) {
      if (completedStepIds.has(node.id)) continue;

      if (areDependenciesMet(node.id, allSteps, completedStepIds)) {
        const input = resolveStepInput(node, context);
        await stepQueue.add('step-execution', {
          executionId: context.executionId,
          workflowId: context.workflowId,
          tenantId: context.tenantId,
          step: node,
          input,
          config: context.config,
          triggerType: context.triggerType,
          triggerInput: context.input,
        }, {
          attempts: context.config.retries + 1,
          backoff: {
            type: 'exponential',
            delay: context.config.retryDelay,
          },
        });
      }
    }
  }
}

export const workflowExecutor = new WorkflowExecutor();
