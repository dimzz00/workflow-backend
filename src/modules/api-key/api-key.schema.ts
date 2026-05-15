import { z } from 'zod';

export const createApiKeySchema = z.object({
  name: z.string().min(1).max(255),
  expiresInDays: z.number().int().min(1).max(365).optional(),
});

export const listApiKeysSchema = z.object({
  isActive: z.coerce.boolean().optional(),
});

export const apiKeyIdParamSchema = z.object({
  id: z.string().uuid(),
});

export type CreateApiKeyInput = z.infer<typeof createApiKeySchema>;
