import { Router, Request, Response, NextFunction } from 'express';
import { aiService } from './ai.service';
import { generateWorkflowSchema, suggestStepsSchema } from './ai.schema';
import { authenticate } from '../../middleware';

const router = Router();

function validate<T>(schema: { parse: (data: unknown) => T }, data: unknown): T {
  return schema.parse(data);
}

router.post(
  '/generate-workflow',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { prompt } = validate(generateWorkflowSchema, req.body);
      const result = await aiService.generateWorkflow(prompt);
      res.status(200).json({ data: result, aiConfigured: aiService.isConfigured() });
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  '/suggest-steps',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { workflowId, prompt } = validate(suggestStepsSchema, req.body);
      const result = await aiService.suggestSteps(workflowId, prompt);
      res.status(200).json({ data: result });
    } catch (error) {
      next(error);
    }
  },
);

export { router as aiRouter };
