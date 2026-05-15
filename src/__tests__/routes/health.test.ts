import { describe, it, expect, vi, beforeEach } from 'vitest';
import express from 'express';
import request from 'supertest';
import { healthRouter } from '../../routes/health';

vi.mock('../../lib/prisma', () => ({
  checkDatabaseConnection: vi.fn(),
}));

vi.mock('../../lib/redis', () => ({
  checkRedisConnection: vi.fn(),
}));

import { checkDatabaseConnection } from '../../lib/prisma';
import { checkRedisConnection } from '../../lib/redis';

const app = express();
app.use('/health', healthRouter);

describe('GET /health', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 200 when all services are healthy', async () => {
    vi.mocked(checkDatabaseConnection).mockResolvedValue(true);
    vi.mocked(checkRedisConnection).mockResolvedValue(true);

    const res = await request(app).get('/health');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.checks.database).toBe('ok');
    expect(res.body.checks.redis).toBe('ok');
    expect(res.body).toHaveProperty('timestamp');
    expect(res.body).toHaveProperty('version');
  });

  it('returns 503 when database is down', async () => {
    vi.mocked(checkDatabaseConnection).mockResolvedValue(false);
    vi.mocked(checkRedisConnection).mockResolvedValue(true);

    const res = await request(app).get('/health');

    expect(res.status).toBe(503);
    expect(res.body.status).toBe('degraded');
    expect(res.body.checks.database).toBe('error');
    expect(res.body.checks.redis).toBe('ok');
  });

  it('returns 503 when redis is down', async () => {
    vi.mocked(checkDatabaseConnection).mockResolvedValue(true);
    vi.mocked(checkRedisConnection).mockResolvedValue(false);

    const res = await request(app).get('/health');

    expect(res.status).toBe(503);
    expect(res.body.status).toBe('degraded');
    expect(res.body.checks.database).toBe('ok');
    expect(res.body.checks.redis).toBe('error');
  });

  it('returns 503 when all services are down', async () => {
    vi.mocked(checkDatabaseConnection).mockResolvedValue(false);
    vi.mocked(checkRedisConnection).mockResolvedValue(false);

    const res = await request(app).get('/health');

    expect(res.status).toBe(503);
    expect(res.body.status).toBe('degraded');
    expect(res.body.checks.database).toBe('error');
    expect(res.body.checks.redis).toBe('error');
  });

  it('returns JSON content type', async () => {
    vi.mocked(checkDatabaseConnection).mockResolvedValue(true);
    vi.mocked(checkRedisConnection).mockResolvedValue(true);

    const res = await request(app).get('/health');

    expect(res.headers['content-type']).toMatch(/json/);
  });
});
