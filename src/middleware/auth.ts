import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../lib/jwt';
import { AuthenticationError } from '../shared/errors';

export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    next(new AuthenticationError('Missing or invalid authorization header'));
    return;
  }

  const token = header.slice(7);
  try {
    const payload = verifyAccessToken(token);
    req.context.userId = payload.sub;
    req.context.tenantId = payload.tenantId;
    req.context.roles = payload.roles;
    next();
  } catch {
    next(new AuthenticationError('Invalid or expired token'));
  }
}

export function optionalAuth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    next();
    return;
  }

  const token = header.slice(7);
  try {
    const payload = verifyAccessToken(token);
    req.context.userId = payload.sub;
    req.context.tenantId = payload.tenantId;
    req.context.roles = payload.roles;
  } catch {
    // silently ignore invalid tokens for optional auth
  }
  next();
}
