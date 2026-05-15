import { Request, Response, NextFunction } from 'express';
import { env } from '../config';
import { redis } from '../lib/redis';
import { RateLimitError } from '../shared/errors';

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const memoryStore = new Map<string, RateLimitEntry>();

const CLEANUP_INTERVAL = 60_000;

setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of memoryStore.entries()) {
    if (entry.resetAt <= now) {
      memoryStore.delete(key);
    }
  }
}, CLEANUP_INTERVAL);

function memoryRateLimit(req: Request, _res: Response, next: NextFunction): void {
  const key = `${req.context.tenantId || 'anonymous'}:${req.ip}`;
  const now = Date.now();
  const entry = memoryStore.get(key);

  if (!entry || entry.resetAt <= now) {
    memoryStore.set(key, { count: 1, resetAt: now + env.RATE_LIMIT_WINDOW_MS });
    next();
    return;
  }

  if (entry.count >= env.RATE_LIMIT_MAX) {
    next(new RateLimitError());
    return;
  }

  entry.count++;
  next();
}

export async function rateLimit(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  const key = `ratelimit:${req.context.tenantId || 'anonymous'}:${req.ip}`;

  try {
    const count = await redis.incr(key);

    if (count === 1) {
      await redis.pexpire(key, env.RATE_LIMIT_WINDOW_MS);
    }

    if (count > env.RATE_LIMIT_MAX) {
      next(new RateLimitError());
      return;
    }

    next();
  } catch {
    memoryRateLimit(req, _res, next);
  }
}
