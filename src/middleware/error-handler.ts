import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../shared/errors';
import { logger } from '../shared/logger';
import { ApiErrorResponse } from '../shared/types';

export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  const correlationId = req.context?.correlationId || 'unknown';

  if (err instanceof AppError) {
    const response: ApiErrorResponse = {
      error: {
        code: err.code,
        message: err.message,
        details: err.details,
        correlationId,
      },
    };

    if (err.statusCode >= 500) {
      logger.error({ err, correlationId }, err.message);
    } else {
      logger.warn({ err, correlationId }, err.message);
    }

    res.status(err.statusCode).json(response);
    return;
  }

  if (err instanceof ZodError) {
    const details = err.errors.map((e) => ({
      field: e.path.join('.'),
      message: e.message,
    }));

    const response: ApiErrorResponse = {
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        details,
        correlationId,
      },
    };

    logger.warn({ err, correlationId }, 'Validation error');
    res.status(400).json(response);
    return;
  }

  logger.error({ err, correlationId }, 'Unhandled error');

  const response: ApiErrorResponse = {
    error: {
      code: 'INTERNAL_ERROR',
      message: 'Internal server error',
      correlationId,
    },
  };

  res.status(500).json(response);
}
