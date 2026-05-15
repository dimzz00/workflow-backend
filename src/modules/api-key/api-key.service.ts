import crypto from 'crypto';
import { apiKeyRepository } from './api-key.repository';
import { redis } from '../../lib/redis';
import { NotFoundError } from '../../shared/errors';
import type { CreateApiKeyResult, ApiKeyResponse } from './api-key.types';
import type { CreateApiKeyInput } from './api-key.schema';

function generateApiKey(): { key: string; keyHash: string; prefix: string } {
  const raw = crypto.randomBytes(32).toString('hex');
  const prefix = raw.slice(0, 8);
  const key = `ff_${raw}`;
  const keyHash = crypto.createHash('sha256').update(key).digest('hex');
  return { key, keyHash, prefix };
}

function toResponse(apiKey: any): ApiKeyResponse {
  return {
    id: apiKey.id,
    name: apiKey.name,
    prefix: apiKey.prefix,
    lastUsedAt: apiKey.lastUsedAt?.toISOString() ?? null,
    expiresAt: apiKey.expiresAt?.toISOString() ?? null,
    isActive: apiKey.isActive,
    createdAt: apiKey.createdAt.toISOString(),
  };
}

export const apiKeyService = {
  async create(
    input: CreateApiKeyInput & { tenantId: string; createdById: string },
  ): Promise<CreateApiKeyResult> {
    const { key, keyHash, prefix } = generateApiKey();

    const expiresAt = input.expiresInDays
      ? new Date(Date.now() + input.expiresInDays * 24 * 60 * 60 * 1000)
      : undefined;

    const apiKey = await apiKeyRepository.create({
      tenantId: input.tenantId,
      name: input.name,
      keyHash,
      prefix,
      createdBy: input.createdById,
      expiresAt,
    });

    return {
      id: apiKey.id,
      name: apiKey.name,
      prefix: apiKey.prefix,
      key,
      lastUsedAt: null,
      expiresAt: apiKey.expiresAt?.toISOString() ?? null,
      isActive: apiKey.isActive,
      createdAt: apiKey.createdAt.toISOString(),
    };
  },

  async list(tenantId: string, isActive?: boolean): Promise<ApiKeyResponse[]> {
    const keys = await apiKeyRepository.findByTenant(tenantId, isActive);
    return keys.map(toResponse);
  },

  async delete(id: string, tenantId: string): Promise<void> {
    const apiKey = await apiKeyRepository.findById(id);

    if (!apiKey || apiKey.tenantId !== tenantId) {
      throw new NotFoundError('API key not found');
    }

    await apiKeyRepository.delete(id);
  },

  async validateApiKey(key: string): Promise<{
    valid: boolean;
    tenantId?: string;
    apiKeyId?: string;
  }> {
    if (!key.startsWith('ff_')) {
      return { valid: false };
    }

    const keyHash = crypto.createHash('sha256').update(key).digest('hex');
    const apiKey = await apiKeyRepository.findByKeyHash(keyHash);

    if (!apiKey) {
      return { valid: false };
    }

    if (apiKey.expiresAt && apiKey.expiresAt < new Date()) {
      return { valid: false };
    }

    if (!apiKey.isActive) {
      return { valid: false };
    }

    const throttleKey = `apikey:lastused:${apiKey.id}`;
    try {
      const recentlyUpdated = await redis.get(throttleKey);
      if (!recentlyUpdated) {
        await apiKeyRepository.updateLastUsed(apiKey.id).catch(() => {});
        await redis.setex(throttleKey, 300, '1');
      }
    } catch {
      await apiKeyRepository.updateLastUsed(apiKey.id).catch(() => {});
    }

    return {
      valid: true,
      tenantId: apiKey.tenantId,
      apiKeyId: apiKey.id,
    };
  },
};
