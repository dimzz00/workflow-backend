import { describe, it, expect } from 'vitest';
import {
  createExecutionSchema,
  listExecutionsSchema,
  executionIdParamSchema,
  cancelExecutionSchema,
  retryExecutionSchema,
} from '../../../modules/execution/execution.schema';

describe('createExecutionSchema', () => {
  it('accepts valid input with defaults', () => {
    const result = createExecutionSchema.parse({
      workflowId: '550e8400-e29b-41d4-a716-446655440000',
    });
    expect(result.triggerType).toBe('manual');
    expect(result.input).toEqual({});
  });

  it('accepts custom trigger type and input', () => {
    const result = createExecutionSchema.parse({
      workflowId: '550e8400-e29b-41d4-a716-446655440000',
      triggerType: 'scheduled',
      input: { key: 'value' },
    });
    expect(result.triggerType).toBe('scheduled');
    expect(result.input).toEqual({ key: 'value' });
  });

  it('rejects invalid UUID', () => {
    expect(() =>
      createExecutionSchema.parse({ workflowId: 'not-a-uuid' }),
    ).toThrow();
  });

  it('rejects invalid trigger type', () => {
    expect(() =>
      createExecutionSchema.parse({
        workflowId: '550e8400-e29b-41d4-a716-446655440000',
        triggerType: 'invalid',
      }),
    ).toThrow();
  });
});

describe('listExecutionsSchema', () => {
  it('applies defaults', () => {
    const result = listExecutionsSchema.parse({});
    expect(result.page).toBe(1);
    expect(result.limit).toBe(20);
  });

  it('accepts valid status filter', () => {
    const result = listExecutionsSchema.parse({ status: 'failed' });
    expect(result.status).toBe('failed');
  });

  it('rejects invalid status', () => {
    expect(() => listExecutionsSchema.parse({ status: 'invalid' })).toThrow();
  });

  it('coerces string page to number', () => {
    const result = listExecutionsSchema.parse({ page: '3', limit: '10' });
    expect(result.page).toBe(3);
    expect(result.limit).toBe(10);
  });
});

describe('executionIdParamSchema', () => {
  it('accepts valid UUID', () => {
    const result = executionIdParamSchema.parse({ id: '550e8400-e29b-41d4-a716-446655440000' });
    expect(result.id).toBe('550e8400-e29b-41d4-a716-446655440000');
  });

  it('rejects invalid UUID', () => {
    expect(() => executionIdParamSchema.parse({ id: 'abc' })).toThrow();
  });
});

describe('cancelExecutionSchema', () => {
  it('accepts empty body', () => {
    const result = cancelExecutionSchema.parse({});
    expect(result.reason).toBeUndefined();
  });

  it('accepts reason', () => {
    const result = cancelExecutionSchema.parse({ reason: 'User requested' });
    expect(result.reason).toBe('User requested');
  });

  it('rejects too long reason', () => {
    expect(() =>
      cancelExecutionSchema.parse({ reason: 'x'.repeat(501) }),
    ).toThrow();
  });
});

describe('retryExecutionSchema', () => {
  it('accepts valid UUID', () => {
    const result = retryExecutionSchema.parse({ executionId: '550e8400-e29b-41d4-a716-446655440000' });
    expect(result.executionId).toBe('550e8400-e29b-41d4-a716-446655440000');
  });

  it('rejects invalid UUID', () => {
    expect(() => retryExecutionSchema.parse({ executionId: 'bad' })).toThrow();
  });
});
