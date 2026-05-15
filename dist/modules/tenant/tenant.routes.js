"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.tenantRouter = void 0;
const express_1 = require("express");
const tenant_service_1 = require("./tenant.service");
const tenant_schema_1 = require("./tenant.schema");
const middleware_1 = require("../../middleware");
const router = (0, express_1.Router)();
exports.tenantRouter = router;
router.use(middleware_1.authenticate);
router.get('/:id', async (req, res, next) => {
    try {
        const tenant = await tenant_service_1.tenantService.getTenant(req.params.id);
        res.status(200).json({ data: tenant });
    }
    catch (error) {
        next(error);
    }
});
router.patch('/:id', async (req, res, next) => {
    try {
        const input = tenant_schema_1.updateTenantSchema.parse(req.body);
        const tenant = await tenant_service_1.tenantService.updateTenant(req.params.id, req.context.userId, input);
        res.status(200).json({ data: tenant });
    }
    catch (error) {
        next(error);
    }
});
router.get('/:id/members', async (req, res, next) => {
    try {
        const members = await tenant_service_1.tenantService.listMembers(req.params.id);
        res.status(200).json({ data: members });
    }
    catch (error) {
        next(error);
    }
});
router.post('/:id/members', async (req, res, next) => {
    try {
        const input = tenant_schema_1.inviteMemberSchema.parse(req.body);
        const member = await tenant_service_1.tenantService.inviteMember(req.params.id, req.context.userId, input);
        res.status(201).json({ data: member });
    }
    catch (error) {
        next(error);
    }
});
router.delete('/:id/members/:userId', async (req, res, next) => {
    try {
        await tenant_service_1.tenantService.removeMember(req.params.id, req.context.userId, req.params.userId);
        res.status(204).send();
    }
    catch (error) {
        next(error);
    }
});
//# sourceMappingURL=tenant.routes.js.map