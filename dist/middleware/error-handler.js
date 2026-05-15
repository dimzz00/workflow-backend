"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = errorHandler;
const zod_1 = require("zod");
const errors_1 = require("../shared/errors");
const logger_1 = require("../shared/logger");
function errorHandler(err, req, res, _next) {
    const correlationId = req.context?.correlationId || 'unknown';
    if (err instanceof errors_1.AppError) {
        const response = {
            error: {
                code: err.code,
                message: err.message,
                details: err.details,
                correlationId,
            },
        };
        if (err.statusCode >= 500) {
            logger_1.logger.error({ err, correlationId }, err.message);
        }
        else {
            logger_1.logger.warn({ err, correlationId }, err.message);
        }
        res.status(err.statusCode).json(response);
        return;
    }
    if (err instanceof zod_1.ZodError) {
        const details = err.errors.map((e) => ({
            field: e.path.join('.'),
            message: e.message,
        }));
        const response = {
            error: {
                code: 'VALIDATION_ERROR',
                message: 'Validation failed',
                details,
                correlationId,
            },
        };
        logger_1.logger.warn({ err, correlationId }, 'Validation error');
        res.status(400).json(response);
        return;
    }
    logger_1.logger.error({ err, correlationId }, 'Unhandled error');
    const response = {
        error: {
            code: 'INTERNAL_ERROR',
            message: 'Internal server error',
            correlationId,
        },
    };
    res.status(500).json(response);
}
//# sourceMappingURL=error-handler.js.map