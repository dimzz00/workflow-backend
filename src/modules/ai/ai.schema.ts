import { z } from 'zod';

export const generateWorkflowSchema = z.object({
  prompt: z.string().min(10).max(2000),
});

export const suggestStepsSchema = z.object({
  workflowId: z.string().uuid(),
  prompt: z.string().min(5).max(1000),
});

export const aiConfigSchema = z.object({
  model: z.string().min(1).default('gpt-4o-mini'),
  temperature: z.number().min(0).max(2).default(0.7),
  maxTokens: z.number().int().min(50).max(4096).default(1024),
});

export type GenerateWorkflowInput = z.infer<typeof generateWorkflowSchema>;
export type SuggestStepsInput = z.infer<typeof suggestStepsSchema>;
