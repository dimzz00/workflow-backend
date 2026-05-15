import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { env } from '../config';
import { RequestContext } from '../shared/types';

declare global {
  namespace Express {
    interface Request {
      context: RequestContext;
    }
  }
}

export function requestContext(req: Request, _res: Response, next: NextFunction): void {
  const correlationId = (req.headers['x-correlation-id'] as string) || uuidv4();
  const tenantId = (req.headers[env.TENANT_ID_HEADER] as string) || null;

  req.context = {
    correlationId,
    tenantId,
    userId: null,
    roles: [],
    startTime: Date.now(),
  };

  next();
}
