import { Router, Request, Response, NextFunction } from 'express';
import { tenantService } from './tenant.service';
import { updateTenantSchema, inviteMemberSchema } from './tenant.schema';
import { authenticate } from '../../middleware';
import type { TenantResponse, MemberResponse } from './tenant.types';

const router = Router();

router.use(authenticate);

router.get(
  '/:id',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const tenant: TenantResponse = await tenantService.getTenant(req.params.id);
      res.status(200).json({ data: tenant });
    } catch (error) {
      next(error);
    }
  },
);

router.patch(
  '/:id',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const input = updateTenantSchema.parse(req.body);
      const tenant: TenantResponse = await tenantService.updateTenant(
        req.params.id,
        req.context.userId!,
        input,
      );
      res.status(200).json({ data: tenant });
    } catch (error) {
      next(error);
    }
  },
);

router.get(
  '/:id/members',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const members: MemberResponse[] = await tenantService.listMembers(req.params.id);
      res.status(200).json({ data: members });
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  '/:id/members',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const input = inviteMemberSchema.parse(req.body);
      const member: MemberResponse = await tenantService.inviteMember(
        req.params.id,
        req.context.userId!,
        input,
      );
      res.status(201).json({ data: member });
    } catch (error) {
      next(error);
    }
  },
);

router.delete(
  '/:id/members/:userId',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await tenantService.removeMember(
        req.params.id,
        req.context.userId!,
        req.params.userId,
      );
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  },
);

export { router as tenantRouter };
