import { Router, Request, Response, NextFunction } from 'express';
import { apiKeyService } from './api-key.service';
import { createApiKeySchema, listApiKeysSchema, apiKeyIdParamSchema } from './api-key.schema';
import { authenticate } from '../../middleware';

const router = Router();

function validate<T>(schema: { parse: (data: unknown) => T }, data: unknown): T {
  return schema.parse(data);
}

router.post(
  '/',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const input = validate(createApiKeySchema, req.body);
      const result = await apiKeyService.create({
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
      const input = validate(listApiKeysSchema, req.query);
      const result = await apiKeyService.list(req.context.tenantId!, input.isActive);
      res.status(200).json({ data: result });
    } catch (error) {
      next(error);
    }
  },
);

router.delete(
  '/:id',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = validate(apiKeyIdParamSchema, req.params);
      await apiKeyService.delete(id, req.context.tenantId!);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  },
);

export { router as apiKeyRouter };
