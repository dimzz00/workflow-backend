"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireRole = requireRole;
exports.requireAdmin = requireAdmin;
const errors_1 = require("../shared/errors");
function requireRole(...roles) {
    return (req, _res, next) => {
        const userRoles = req.context.roles || [];
        const hasRole = roles.some((role) => userRoles.includes(role));
        if (!hasRole) {
            next(new errors_1.AuthorizationError(`Required role(s): ${roles.join(', ')}`));
            return;
        }
        next();
    };
}
function requireAdmin(req, _res, next) {
    if (!req.context.roles?.includes('admin')) {
        next(new errors_1.AuthorizationError('Admin access required'));
        return;
    }
    next();
}
//# sourceMappingURL=rbac.js.map