"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requestContext = requestContext;
const uuid_1 = require("uuid");
const config_1 = require("../config");
function requestContext(req, _res, next) {
    const correlationId = req.headers['x-correlation-id'] || (0, uuid_1.v4)();
    const tenantId = req.headers[config_1.env.TENANT_ID_HEADER] || null;
    req.context = {
        correlationId,
        tenantId,
        userId: null,
        roles: [],
        startTime: Date.now(),
    };
    next();
}
//# sourceMappingURL=request-context.js.map