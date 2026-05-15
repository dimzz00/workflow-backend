import { Router, Request, Response, NextFunction } from 'express';
import { executionService } from './execution.service';
import {
  createExecutionSchema,
  listExecutionsSchema,
  executionIdParamSchema,
  cancelExecutionSchema,
  retryExecutionSchema,
  listExecutionLogsSchema,
} from './execution.schema';
import { authenticate } from '../../middleware';
import type { ExecutionResponse } from './execution.types';

const router = Router();

function validate<T>(schema: { parse: (data: unknown) => T }, data: unknown): T {
  return schema.parse(data);
}

router.post(
  '/',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const input = validate(createExecutionSchema, req.body);
      const result: ExecutionResponse = await executionService.trigger({
        ...input,
        tenantId: req.context.tenantId!,
        createdById: req.context.userId!,
      });
      res.status(201).json({ data: result });
    } catch (error) {
      next(error);
    }
  },
);

router.get(
  '/',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const input = validate(listExecutionsSchema, req.query);
      const result = await executionService.listExecutions({
        ...input,
        tenantId: req.context.tenantId!,
      });
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },
);

router.get(
  '/:id',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = validate(executionIdParamSchema, req.params);
      const result: ExecutionResponse = await executionService.getExecution(
        id,
        req.context.tenantId!,
      );
      res.status(200).json({ data: result });
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  '/:id/cancel',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = validate(executionIdParamSchema, req.params);
      validate(cancelExecutionSchema, req.body);
      const result: ExecutionResponse = await executionService.cancelExecution(
        id,
        req.context.tenantId!,
      );
      res.status(200).json({ data: result });
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  '/:id/retry',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = validate(executionIdParamSchema, req.params);
      validate(retryExecutionSchema, { executionId: id });
      const result: ExecutionResponse = await executionService.retryExecution({
        executionId: id,
        tenantId: req.context.tenantId!,
        createdById: req.context.userId!,
      });
      res.status(201).json({ data: result });
    } catch (error) {
      next(error);
    }
  },
);

router.get(
  '/:id/steps',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = validate(executionIdParamSchema, req.params);
      const result = await executionService.getStepExecutions(
        id,
        req.context.tenantId!,
      );
      res.status(200).json({ data: result });
    } catch (error) {
      next(error);
    }
  },
);

router.get(
  '/:id/logs',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = validate(executionIdParamSchema, req.params);
      const { limit, cursor } = validate(listExecutionLogsSchema, req.query);
      const result = await executionService.getExecutionLogs(
        id,
        req.context.tenantId!,
        { limit, cursor },
      );
      res.status(200).json({ data: result });
    } catch (error) {
      next(error);
    }
  },
);

export { router as executionRouter };
