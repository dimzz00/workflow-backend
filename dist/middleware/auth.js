"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authenticate = authenticate;
exports.optionalAuth = optionalAuth;
const jwt_1 = require("../lib/jwt");
const errors_1 = require("../shared/errors");
function authenticate(req, _res, next) {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
        next(new errors_1.AuthenticationError('Missing or invalid authorization header'));
        return;
    }
    const token = header.slice(7);
    try {
        const payload = (0, jwt_1.verifyAccessToken)(token);
        req.context.userId = payload.sub;
        req.context.tenantId = payload.tenantId;
        req.context.roles = payload.roles;
        next();
    }
    catch {
        next(new errors_1.AuthenticationError('Invalid or expired token'));
    }
}
function optionalAuth(req, _res, next) {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
        next();
        return;
    }
    const token = header.slice(7);
    try {
        const payload = (0, jwt_1.verifyAccessToken)(token);
        req.context.userId = payload.sub;
        req.context.tenantId = payload.tenantId;
        req.context.roles = payload.roles;
    }
    catch {
        // silently ignore invalid tokens for optional auth
    }
    next();
}
//# sourceMappingURL=auth.js.map