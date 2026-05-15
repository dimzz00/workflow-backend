"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authRouter = void 0;
const express_1 = require("express");
const auth_service_1 = require("./auth.service");
const auth_schema_1 = require("./auth.schema");
const middleware_1 = require("../../middleware");
const router = (0, express_1.Router)();
exports.authRouter = router;
function validate(schema, data) {
    const result = schema.parse(data);
    return result;
}
router.post('/register', async (req, res, next) => {
    try {
        const input = validate(auth_schema_1.registerSchema, req.body);
        const result = await auth_service_1.authService.register(input);
        res.status(201).json({ data: result });
    }
    catch (error) {
        next(error);
    }
});
router.post('/login', async (req, res, next) => {
    try {
        const input = validate(auth_schema_1.loginSchema, req.body);
        const result = await auth_service_1.authService.login(input);
        res.status(200).json({ data: result });
    }
    catch (error) {
        next(error);
    }
});
router.post('/refresh', async (req, res, next) => {
    try {
        const input = validate(auth_schema_1.refreshSchema, req.body);
        const result = await auth_service_1.authService.refresh(input.refreshToken);
        res.status(200).json({ data: result });
    }
    catch (error) {
        next(error);
    }
});
router.post('/logout', middleware_1.authenticate, async (req, res, next) => {
    try {
        await auth_service_1.authService.logout(req.context.userId);
        res.status(204).send();
    }
    catch (error) {
        next(error);
    }
});
router.get('/me', middleware_1.authenticate, async (req, res, next) => {
    try {
        const profile = await auth_service_1.authService.getProfile(req.context.userId);
        res.status(200).json({ data: profile });
    }
    catch (error) {
        next(error);
    }
});
//# sourceMappingURL=auth.routes.js.map