import { Request, Response, NextFunction } from 'express';
import { apiKeyService } from '../modules/api-key/api-key.service';
import { AuthenticationError } from '../shared/errors';

export async function authenticateWithApiKey(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  const header = req.headers['x-api-key'] as string | undefined;

  if (!header) {
    next(new AuthenticationError('Missing X-API-Key header'));
    return;
  }

  try {
    const result = await apiKeyService.validateApiKey(header);

    if (!result.valid || !result.tenantId) {
      next(new AuthenticationError('Invalid or expired API key'));
      return;
    }

    req.context.tenantId = result.tenantId;
    req.context.userId = null;
    req.context.roles = ['api'];

    next();
  } catch (error) {
    next(new AuthenticationError('Invalid or expired API key'));
  }
}

export async function authenticateAny(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const authHeader = req.headers.authorization;

  if (authHeader?.startsWith('Bearer ff_')) {
    const key = authHeader.slice(7);
    try {
      const result = await apiKeyService.validateApiKey(key);

      if (!result.valid || !result.tenantId) {
        next(new AuthenticationError('Invalid or expired API key'));
        return;
      }

      req.context.tenantId = result.tenantId;
      req.context.userId = null;
      req.context.roles = ['api'];
      next();
      return;
    } catch {
      next(new AuthenticationError('Invalid or expired API key'));
      return;
    }
  }

  const { authenticate } = require('./auth');
  authenticate(req, res, next);
}
