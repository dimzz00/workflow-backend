export interface ApiKeyResponse {
  id: string;
  name: string;
  prefix: string;
  key?: string;
  lastUsedAt: string | null;
  expiresAt: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface CreateApiKeyResult {
  id: string;
  name: string;
  prefix: string;
  key: string;
  lastUsedAt: null;
  expiresAt: string | null;
  isActive: boolean;
  createdAt: string;
}
