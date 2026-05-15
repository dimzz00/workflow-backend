"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.logger = void 0;
exports.createChildLogger = createChildLogger;
const pino_1 = __importDefault(require("pino"));
const config_1 = require("../../config");
exports.logger = (0, pino_1.default)({
    level: config_1.env.LOG_LEVEL,
    transport: config_1.env.NODE_ENV === 'development'
        ? {
            target: 'pino-pretty',
            options: {
                colorize: true,
                translateTime: 'SYS:standard',
                ignore: 'pid,hostname',
            },
        }
        : undefined,
    redact: {
        paths: ['password', 'passwordHash', 'token', 'secret', 'authorization'],
        censor: '[REDACTED]',
    },
    serializers: {
        req: (req) => ({
            method: req.method,
            url: req.url,
            correlationId: req.correlationId,
            tenantId: req.tenantId,
        }),
        res: (res) => ({
            statusCode: res.statusCode,
        }),
        err: pino_1.default.stdSerializers.err,
    },
});
function createChildLogger(metadata) {
    return exports.logger.child(metadata);
}
//# sourceMappingURL=index.js.map