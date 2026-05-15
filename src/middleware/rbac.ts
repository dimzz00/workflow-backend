import { Request, Response, NextFunction } from 'express';
import { AuthorizationError } from '../shared/errors';

export function requireRole(...roles: string[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const userRoles = req.context.roles || [];

    const hasRole = roles.some((role) => userRoles.includes(role));
    if (!hasRole) {
      next(
        new AuthorizationError(
          `Required role(s): ${roles.join(', ')}`,
        ),
      );
      return;
    }

    next();
  };
}

export function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
  if (!req.context.roles?.includes('admin')) {
    next(new AuthorizationError('Admin access required'));
    return;
  }
  next();
}
