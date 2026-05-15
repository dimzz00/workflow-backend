import { Router, Request, Response } from 'express';
import { checkDatabaseConnection } from '../lib/prisma';
import { checkRedisConnection } from '../lib/redis';
import type { HealthCheckResult } from '../shared/types';

const router = Router();

router.get('/', async (_req: Request, res: Response) => {
  const [dbOk, redisOk] = await Promise.all([
    checkDatabaseConnection(),
    checkRedisConnection(),
  ]);

  const checks = {
    database: dbOk ? ('ok' as const) : ('error' as const),
    redis: redisOk ? ('ok' as const) : ('error' as const),
  };

  const status: HealthCheckResult['status'] =
    checks.database === 'ok' && checks.redis === 'ok'
      ? 'ok'
      : 'degraded';

  const result: HealthCheckResult = {
    status,
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    checks,
  };

  const httpStatus = status === 'ok' ? 200 : 503;
  res.status(httpStatus).json(result);
});

export { router as healthRouter };
