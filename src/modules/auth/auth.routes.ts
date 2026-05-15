import { Router, Request, Response, NextFunction } from 'express';
import { authService } from './auth.service';
import { registerSchema, loginSchema, refreshSchema } from './auth.schema';
import { authenticate } from '../../middleware';
import type { AuthResponse, UserProfile } from './auth.types';

const router = Router();

function validate<T>(schema: { parse: (data: unknown) => T }, data: unknown): T {
  const result = schema.parse(data);
  return result;
}

router.post(
  '/register',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const input = validate(registerSchema, req.body);
      const result: AuthResponse = await authService.register(input);
      res.status(201).json({ data: result });
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  '/login',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const input = validate(loginSchema, req.body);
      const result: AuthResponse = await authService.login(input);
      res.status(200).json({ data: result });
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  '/refresh',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const input = validate(refreshSchema, req.body);
      const result: AuthResponse = await authService.refresh(input.refreshToken);
      res.status(200).json({ data: result });
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  '/logout',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await authService.logout(req.context.userId!);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  },
);

router.get(
  '/me',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const profile: UserProfile = await authService.getProfile(req.context.userId!);
      res.status(200).json({ data: profile });
    } catch (error) {
      next(error);
    }
  },
);

export { router as authRouter };
