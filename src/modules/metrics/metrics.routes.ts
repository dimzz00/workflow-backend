import { Router, Request, Response, NextFunction } from 'express';
import { metricsService } from './metrics.service';
import { authenticate } from '../../middleware';

const router = Router();

router.get(
  '/executions',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await metricsService.getExecutionStats(
        req.context.tenantId!,
      );
      res.status(200).json({ data: result });
    } catch (error) {
      next(error);
    }
  },
);

router.get(
  '/workflows',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await metricsService.getWorkflowStats(
        req.context.tenantId!,
      );
      res.status(200).json({ data: result });
    } catch (error) {
      next(error);
    }
  },
);

export { router as metricsRouter };
