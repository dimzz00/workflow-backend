"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.app = void 0;
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const config_1 = require("./config");
const middleware_1 = require("./middleware");
const health_1 = require("./routes/health");
const auth_routes_1 = require("./modules/auth/auth.routes");
const tenant_routes_1 = require("./modules/tenant/tenant.routes");
const app = (0, express_1.default)();
exports.app = app;
app.use((0, helmet_1.default)());
app.use((0, cors_1.default)({ origin: config_1.env.CORS_ORIGIN, credentials: true }));
app.use(express_1.default.json({ limit: '1mb' }));
app.use(middleware_1.requestContext);
app.use('/api/v1/health', health_1.healthRouter);
app.use('/api/v1/auth', auth_routes_1.authRouter);
app.use('/api/v1/tenants', tenant_routes_1.tenantRouter);
app.use(middleware_1.errorHandler);
//# sourceMappingURL=app.js.map