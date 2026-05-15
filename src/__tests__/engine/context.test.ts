import { describe, it, expect } from 'vitest';
import {
  createExecutionContext,
  resolveStepInput,
  aggregateOutputs,
  getStepOutput,
  allStepsCompleted,
  allStepsSucceeded,
  getFailedSteps,
} from '../../engine/context';

function makeNode(id: string, deps: string[] = []) {
  return { id, type: 'action', label: `Step ${id}`, config: {}, dependencies: deps };
}

describe('createExecutionContext', () => {
  it('creates context with defaults', () => {
    const ctx = createExecutionContext({
      executionId: 'exec-1',
      workflowId: 'wf-1',
      tenantId: 'tenant-1',
      triggerType: 'manual',
      input: { foo: 'bar' },
    });
    expect(ctx.executionId).toBe('exec-1');
    expect(ctx.config.timeout).toBe(300_000);
    expect(ctx.config.retries).toBe(3);
    expect(ctx.stepResults.size).toBe(0);
  });

  it('creates context with custom config', () => {
    const ctx = createExecutionContext({
      executionId: 'exec-1',
      workflowId: 'wf-1',
      tenantId: 'tenant-1',
      triggerType: 'manual',
      input: {},
      config: { timeout: 10000, retries: 0 },
    });
    expect(ctx.config.timeout).toBe(10000);
    expect(ctx.config.retries).toBe(0);
  });
});

describe('resolveStepInput', () => {
  it('returns merged input for root steps', () => {
    const ctx = createExecutionContext({
      executionId: 'e1', workflowId: 'w1', tenantId: 't1', triggerType: 'manual', input: { x: 1 },
    });
    const step = makeNode('a');
    step.config = { y: 2 };
    const input = resolveStepInput(step, ctx);
    expect(input).toHaveProperty('x', 1);
    expect(input).toHaveProperty('y', 2);
  });

  it('includes dependency outputs', () => {
    const ctx = createExecutionContext({
      executionId: 'e1', workflowId: 'w1', tenantId: 't1', triggerType: 'manual', input: { x: 1 },
    });
    ctx.stepResults.set('a', { stepId: 'a', output: { result: 42 }, status: 'completed', durationMs: 10 });
    const step = makeNode('b', ['a']);
    const input = resolveStepInput(step, ctx) as Record<string, unknown>;
    const deps = input.$dependencies as Record<string, Record<string, unknown>>;
    expect(deps).toBeDefined();
    expect(deps.a).toBeDefined();
    expect(deps.a.result).toBe(42);
    expect(input.$previous).toHaveProperty('result', 42);
  });
});

describe('aggregateOutputs', () => {
  it('aggregates all step outputs', () => {
    const ctx = createExecutionContext({
      executionId: 'e1', workflowId: 'w1', tenantId: 't1', triggerType: 'manual', input: {},
    });
    ctx.stepResults.set('a', { stepId: 'a', output: { x: 1 }, status: 'completed', durationMs: 10 });
    ctx.stepResults.set('b', { stepId: 'b', output: { y: 2 }, status: 'failed', error: 'err', durationMs: 5 });
    const agg = aggregateOutputs(ctx) as Record<string, Record<string, unknown>>;
    expect(agg.a.output).toEqual({ x: 1 });
    expect(agg.b.status).toBe('failed');
    expect(agg.b.error).toBe('err');
  });
});

describe('getStepOutput', () => {
  it('returns output for existing step', () => {
    const ctx = createExecutionContext({
      executionId: 'e1', workflowId: 'w1', tenantId: 't1', triggerType: 'manual', input: {},
    });
    ctx.stepResults.set('a', { stepId: 'a', output: {}, status: 'completed', durationMs: 5 });
    expect(getStepOutput(ctx, 'a')).toBeDefined();
    expect(getStepOutput(ctx, 'nonexistent')).toBeUndefined();
  });
});

describe('allStepsCompleted', () => {
  it('returns true when all steps done', () => {
    const ctx = createExecutionContext({
      executionId: 'e1', workflowId: 'w1', tenantId: 't1', triggerType: 'manual', input: {},
    });
    ctx.stepResults.set('a', { stepId: 'a', output: {}, status: 'completed', durationMs: 5 });
    ctx.stepResults.set('b', { stepId: 'b', output: {}, status: 'failed', durationMs: 5 });
    expect(allStepsCompleted(ctx)).toBe(true);
  });

  it('returns false when steps are pending', () => {
    const ctx = createExecutionContext({
      executionId: 'e1', workflowId: 'w1', tenantId: 't1', triggerType: 'manual', input: {},
    });
    ctx.stepResults.set('a', { stepId: 'a', output: {}, status: 'running', durationMs: 5 });
    expect(allStepsCompleted(ctx)).toBe(false);
  });
});

describe('allStepsSucceeded', () => {
  it('returns true when all steps completed', () => {
    const ctx = createExecutionContext({
      executionId: 'e1', workflowId: 'w1', tenantId: 't1', triggerType: 'manual', input: {},
    });
    ctx.stepResults.set('a', { stepId: 'a', output: {}, status: 'completed', durationMs: 5 });
    expect(allStepsSucceeded(ctx)).toBe(true);
  });

  it('returns false when any step failed', () => {
    const ctx = createExecutionContext({
      executionId: 'e1', workflowId: 'w1', tenantId: 't1', triggerType: 'manual', input: {},
    });
    ctx.stepResults.set('a', { stepId: 'a', output: {}, status: 'completed', durationMs: 5 });
    ctx.stepResults.set('b', { stepId: 'b', output: {}, status: 'failed', durationMs: 5 });
    expect(allStepsSucceeded(ctx)).toBe(false);
  });
});

describe('getFailedSteps', () => {
  it('returns list of failed steps', () => {
    const ctx = createExecutionContext({
      executionId: 'e1', workflowId: 'w1', tenantId: 't1', triggerType: 'manual', input: {},
    });
    ctx.stepResults.set('a', { stepId: 'a', output: {}, status: 'completed', durationMs: 5 });
    ctx.stepResults.set('b', { stepId: 'b', output: {}, status: 'failed', error: 'err', durationMs: 5 });
    const failed = getFailedSteps(ctx);
    expect(failed).toHaveLength(1);
    expect(failed[0].stepId).toBe('b');
  });

  it('returns empty when no failures', () => {
    const ctx = createExecutionContext({
      executionId: 'e1', workflowId: 'w1', tenantId: 't1', triggerType: 'manual', input: {},
    });
    ctx.stepResults.set('a', { stepId: 'a', output: {}, status: 'completed', durationMs: 5 });
    expect(getFailedSteps(ctx)).toHaveLength(0);
  });
});
