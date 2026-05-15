"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handlePrismaError = handlePrismaError;
exports.isUniqueConstraintError = isUniqueConstraintError;
const client_1 = require("@prisma/client");
const errors_1 = require("../shared/errors");
function handlePrismaError(error) {
    if (error instanceof client_1.Prisma.PrismaClientKnownRequestError) {
        switch (error.code) {
            case 'P2002':
                throw new errors_1.ConflictError(`Unique constraint violation on ${error.meta?.target?.join(', ')}`);
            case 'P2025':
                throw new errors_1.NotFoundError('Record not found');
            case 'P2003':
                throw new errors_1.ConflictError('Referenced record does not exist');
            case 'P2014':
                throw new errors_1.ConflictError('Required relation violation');
            default:
                throw new errors_1.InternalError(`Database error: ${error.code}`);
        }
    }
    if (error instanceof client_1.Prisma.PrismaClientValidationError) {
        throw new errors_1.InternalError('Invalid database query');
    }
    throw error;
}
function isUniqueConstraintError(error, fields) {
    if (error instanceof client_1.Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        if (fields) {
            const target = error.meta?.target || [];
            return fields.some((f) => target.includes(f));
        }
        return true;
    }
    return false;
}
//# sourceMappingURL=prisma-errors.js.map