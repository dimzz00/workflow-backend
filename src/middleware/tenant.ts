import { Request, Response, NextFunction } from 'express';
import { env } from '../config';
import { AuthorizationError } from '../shared/errors';

export function resolveTenant(req: Request, _res: Response, next: NextFunction): void {
  const headerTenant = req.headers[env.TENANT_ID_HEADER] as string | undefined;

  if (headerTenant) {
    if (req.context.tenantId && req.context.tenantId !== headerTenant) {
      next(new AuthorizationError('Tenant mismatch between token and header'));
      return;
    }
    req.context.tenantId = headerTenant;
  }

  if (!req.context.tenantId) {
    next(new AuthorizationError('Tenant context is required'));
    return;
  }

  next();
}
