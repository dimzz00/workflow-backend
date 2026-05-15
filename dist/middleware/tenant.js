"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resolveTenant = resolveTenant;
const config_1 = require("../config");
const errors_1 = require("../shared/errors");
function resolveTenant(req, _res, next) {
    const headerTenant = req.headers[config_1.env.TENANT_ID_HEADER];
    if (headerTenant) {
        if (req.context.tenantId && req.context.tenantId !== headerTenant) {
            next(new errors_1.AuthorizationError('Tenant mismatch between token and header'));
            return;
        }
        req.context.tenantId = headerTenant;
    }
    if (!req.context.tenantId) {
        next(new errors_1.AuthorizationError('Tenant context is required'));
        return;
    }
    next();
}
//# sourceMappingURL=tenant.js.map