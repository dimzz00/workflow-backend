import { z } from 'zod';

export const triggerTypeSchema = z.enum(['manual', 'scheduled', 'webhook']);

export const createExecutionSchema = z.object({
  workflowId: z.string().uuid(),
  triggerType: triggerTypeSchema.default('manual'),
  input: z.record(z.unknown()).default({}),
});

export const listExecutionsSchema = z.object({
  workflowId: z.string().uuid().optional(),
  status: z.enum(['pending', 'running', 'completed', 'failed', 'cancelled']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const executionIdParamSchema = z.object({
  id: z.string().uuid(),
});

export const cancelExecutionSchema = z.object({
  reason: z.string().max(500).optional(),
});

export const retryExecutionSchema = z.object({
  executionId: z.string().uuid(),
});

export const listExecutionLogsSchema = z.object({
  limit: z.coerce.number().int().min(1).max(500).default(200),
  cursor: z.string().datetime().optional(),
});

export type CreateExecutionInput = z.infer<typeof createExecutionSchema>;
export type ListExecutionsInput = z.infer<typeof listExecutionsSchema>;
export type CancelExecutionInput = z.infer<typeof cancelExecutionSchema>;
export type RetryExecutionInput = z.infer<typeof retryExecutionSchema>;
export type ListExecutionLogsInput = z.infer<typeof listExecutionLogsSchema>;
