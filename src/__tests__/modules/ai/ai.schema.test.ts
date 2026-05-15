import { describe, it, expect } from 'vitest';
import {
  generateWorkflowSchema,
  suggestStepsSchema,
  aiConfigSchema,
} from '../../../modules/ai/ai.schema';

describe('generateWorkflowSchema', () => {
  it('accepts valid prompt', () => {
    const result = generateWorkflowSchema.parse({ prompt: 'Create a workflow that sends emails' });
    expect(result.prompt).toBe('Create a workflow that sends emails');
  });

  it('rejects prompt shorter than 10 characters', () => {
    expect(() => generateWorkflowSchema.parse({ prompt: 'short' })).toThrow();
  });

  it('accepts prompt at exactly 10 characters', () => {
    const result = generateWorkflowSchema.parse({ prompt: '1234567890' });
    expect(result.prompt).toBe('1234567890');
  });

  it('rejects prompt longer than 2000 characters', () => {
    expect(() => generateWorkflowSchema.parse({ prompt: 'x'.repeat(2001) })).toThrow();
  });

  it('accepts prompt at exactly 2000 characters', () => {
    const result = generateWorkflowSchema.parse({ prompt: 'x'.repeat(2000) });
    expect(result.prompt.length).toBe(2000);
  });

  it('rejects missing prompt', () => {
    expect(() => generateWorkflowSchema.parse({})).toThrow();
  });

  it('rejects non-string prompt', () => {
    expect(() => generateWorkflowSchema.parse({ prompt: 12345678901 })).toThrow();
  });
});

describe('suggestStepsSchema', () => {
  const validUUID = '550e8400-e29b-41d4-a716-446655440000';

  it('accepts valid input', () => {
    const result = suggestStepsSchema.parse({ workflowId: validUUID, prompt: 'Add more steps' });
    expect(result.workflowId).toBe(validUUID);
    expect(result.prompt).toBe('Add more steps');
  });

  it('rejects invalid UUID', () => {
    expect(() => suggestStepsSchema.parse({ workflowId: 'not-uuid', prompt: 'Add more steps' })).toThrow();
  });

  it('rejects prompt shorter than 5 characters', () => {
    expect(() => suggestStepsSchema.parse({ workflowId: validUUID, prompt: 'abc' })).toThrow();
  });

  it('accepts prompt at exactly 5 characters', () => {
    const result = suggestStepsSchema.parse({ workflowId: validUUID, prompt: '12345' });
    expect(result.prompt).toBe('12345');
  });

  it('rejects prompt longer than 1000 characters', () => {
    expect(() =>
      suggestStepsSchema.parse({ workflowId: validUUID, prompt: 'x'.repeat(1001) }),
    ).toThrow();
  });

  it('rejects missing workflowId', () => {
    expect(() => suggestStepsSchema.parse({ prompt: 'hello world' })).toThrow();
  });

  it('rejects missing prompt', () => {
    expect(() => suggestStepsSchema.parse({ workflowId: validUUID })).toThrow();
  });
});

describe('aiConfigSchema', () => {
  it('applies defaults when parsing empty object', () => {
    const result = aiConfigSchema.parse({});
    expect(result.model).toBe('gpt-4o-mini');
    expect(result.temperature).toBe(0.7);
    expect(result.maxTokens).toBe(1024);
  });

  it('accepts custom model', () => {
    const result = aiConfigSchema.parse({ model: 'gpt-4o' });
    expect(result.model).toBe('gpt-4o');
  });

  it('rejects empty model string', () => {
    expect(() => aiConfigSchema.parse({ model: '' })).toThrow();
  });

  it('accepts temperature at 0', () => {
    const result = aiConfigSchema.parse({ temperature: 0 });
    expect(result.temperature).toBe(0);
  });

  it('accepts temperature at 2', () => {
    const result = aiConfigSchema.parse({ temperature: 2 });
    expect(result.temperature).toBe(2);
  });

  it('rejects temperature above 2', () => {
    expect(() => aiConfigSchema.parse({ temperature: 2.1 })).toThrow();
  });

  it('rejects negative temperature', () => {
    expect(() => aiConfigSchema.parse({ temperature: -0.1 })).toThrow();
  });

  it('accepts maxTokens at boundaries', () => {
    expect(aiConfigSchema.parse({ maxTokens: 50 }).maxTokens).toBe(50);
    expect(aiConfigSchema.parse({ maxTokens: 4096 }).maxTokens).toBe(4096);
  });

  it('rejects maxTokens below 50', () => {
    expect(() => aiConfigSchema.parse({ maxTokens: 49 })).toThrow();
  });

  it('rejects maxTokens above 4096', () => {
    expect(() => aiConfigSchema.parse({ maxTokens: 4097 })).toThrow();
  });

  it('rejects non-integer maxTokens', () => {
    expect(() => aiConfigSchema.parse({ maxTokens: 100.5 })).toThrow();
  });
});
