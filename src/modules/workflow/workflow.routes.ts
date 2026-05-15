import { Router, Request, Response, NextFunction } from 'express';
import { workflowService } from './workflow.service';
import {
  createWorkflowSchema,
  updateWorkflowSchema,
  listWorkflowsSchema,
  workflowIdParamSchema,
  stepIdParamSchema,
  createStepSchema,
  updateStepSchema,
  reorderStepsSchema,
  versionIdParamSchema,
} from './workflow.schema';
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
      const input = validate(createWorkflowSchema, req.body);
      const result = await workflowService.create({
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
      const input = validate(listWorkflowsSchema, req.query);
      const result = await workflowService.list({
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
      const { id } = validate(workflowIdParamSchema, req.params);
      const result = await workflowService.getById(id, req.context.tenantId!);
      res.status(200).json({ data: result });
    } catch (error) {
      next(error);
    }
  },
);

router.patch(
  '/:id',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = validate(workflowIdParamSchema, req.params);
      const input = validate(updateWorkflowSchema, req.body);
      const result = await workflowService.update(id, req.context.tenantId!, input);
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
      const { id } = validate(workflowIdParamSchema, req.params);
      await workflowService.delete(id, req.context.tenantId!);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  '/:id/activate',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = validate(workflowIdParamSchema, req.params);
      const result = await workflowService.activate(id, req.context.tenantId!);
      res.status(200).json({ data: result });
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  '/:id/deactivate',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = validate(workflowIdParamSchema, req.params);
      const result = await workflowService.deactivate(id, req.context.tenantId!);
      res.status(200).json({ data: result });
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  '/:id/steps',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = validate(workflowIdParamSchema, req.params);
      const input = validate(createStepSchema, req.body);
      const result = await workflowService.addStep(id, req.context.tenantId!, input);
      res.status(201).json({ data: result });
    } catch (error) {
      next(error);
    }
  },
);

router.patch(
  '/:id/steps/:stepId',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id, stepId } = validate(stepIdParamSchema, req.params);
      const input = validate(updateStepSchema, req.body);
      const result = await workflowService.updateStep(id, stepId, req.context.tenantId!, input);
      res.status(200).json({ data: result });
    } catch (error) {
      next(error);
    }
  },
);

router.delete(
  '/:id/steps/:stepId',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id, stepId } = validate(stepIdParamSchema, req.params);
      await workflowService.deleteStep(id, stepId, req.context.tenantId!);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  },
);

router.put(
  '/:id/steps/reorder',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = validate(workflowIdParamSchema, req.params);
      const input = validate(reorderStepsSchema, req.body);
      const result = await workflowService.reorderSteps(id, req.context.tenantId!, input);
      res.status(200).json({ data: result });
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  '/:id/versions',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = validate(workflowIdParamSchema, req.params);
      const result = await workflowService.createVersion(
        id,
        req.context.tenantId!,
        req.context.userId!,
      );
      res.status(201).json({ data: result });
    } catch (error) {
      next(error);
    }
  },
);

router.get(
  '/:id/versions',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = validate(workflowIdParamSchema, req.params);
      const result = await workflowService.listVersions(id, req.context.tenantId!);
      res.status(200).json({ data: result });
    } catch (error) {
      next(error);
    }
  },
);

router.get(
  '/:id/versions/:versionId',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id, versionId } = validate(versionIdParamSchema, req.params);
      const result = await workflowService.getVersion(id, versionId, req.context.tenantId!);
      res.status(200).json({ data: result });
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  '/:id/versions/:versionId/restore',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id, versionId } = validate(versionIdParamSchema, req.params);
      const result = await workflowService.restoreVersion(id, versionId, req.context.tenantId!);
      res.status(200).json({ data: result });
    } catch (error) {
      next(error);
    }
  },
);

export { router as workflowRouter };
