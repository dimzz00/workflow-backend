import { z } from 'zod';

export const workflowStatusSchema = z.enum(['draft', 'active', 'inactive']);

export const workflowConfigSchema = z.object({
  timeout: z.number().int().min(1000).max(3600000).default(300000),
  retries: z.number().int().min(0).max(10).default(3),
  retryDelay: z.number().int().min(0).max(60000).default(1000),
  concurrency: z.number().int().min(1).max(50).default(1),
});

export const createWorkflowSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().max(1000).optional(),
  config: workflowConfigSchema.optional(),
});

export const updateWorkflowSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().max(1000).optional(),
  status: workflowStatusSchema.optional(),
  config: workflowConfigSchema.optional(),
});

export const listWorkflowsSchema = z.object({
  status: workflowStatusSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const workflowIdParamSchema = z.object({
  id: z.string().uuid(),
});

export const stepIdParamSchema = z.object({
  id: z.string().uuid(),
  stepId: z.string().uuid(),
});

export const createStepSchema = z.object({
  type: z.string().min(1).max(50),
  label: z.string().min(1).max(255),
  config: z.record(z.unknown()).default({}),
  position: z.object({ x: z.number(), y: z.number() }).default({ x: 0, y: 0 }),
  dependencies: z.array(z.string().uuid()).default([]),
  metadata: z.record(z.unknown()).optional(),
});

export const updateStepSchema = z.object({
  type: z.string().min(1).max(50).optional(),
  label: z.string().min(1).max(255).optional(),
  config: z.record(z.unknown()).optional(),
  position: z.object({ x: z.number(), y: z.number() }).optional(),
  dependencies: z.array(z.string().uuid()).optional(),
  metadata: z.record(z.unknown()).optional(),
});

export const reorderStepsSchema = z.object({
  steps: z.array(z.object({
    id: z.string().uuid(),
    dependencies: z.array(z.string().uuid()),
  })),
});

export const createVersionSchema = z.object({
  label: z.string().max(255).optional(),
});

export const versionIdParamSchema = z.object({
  id: z.string().uuid(),
  versionId: z.string().uuid(),
});

export type CreateWorkflowInput = z.infer<typeof createWorkflowSchema>;
export type UpdateWorkflowInput = z.infer<typeof updateWorkflowSchema>;
export type ListWorkflowsInput = z.infer<typeof listWorkflowsSchema>;
export type CreateStepInput = z.infer<typeof createStepSchema>;
export type UpdateStepInput = z.infer<typeof updateStepSchema>;
export type ReorderStepsInput = z.infer<typeof reorderStepsSchema>;
