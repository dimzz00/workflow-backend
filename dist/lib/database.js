"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildTenantWhere = buildTenantWhere;
exports.buildPaginationArgs = buildPaginationArgs;
exports.formatPaginatedResponse = formatPaginatedResponse;
exports.withTransaction = withTransaction;
const prisma_1 = require("./prisma");
function buildTenantWhere(tenantId, additionalWhere) {
    return { ...(additionalWhere || {}), tenantId };
}
function buildPaginationArgs(args) {
    const perPage = Math.min(args.perPage || 20, 100);
    if (!args.cursor) {
        return { take: perPage + 1 };
    }
    return {
        take: perPage + 1,
        skip: 1,
        cursor: { id: args.cursor },
    };
}
function formatPaginatedResponse(items, perPage) {
    const hasMore = items.length > perPage;
    const data = hasMore ? items.slice(0, perPage) : items;
    return {
        data,
        meta: {
            nextCursor: hasMore && data.length > 0 ? data[data.length - 1].id : null,
            hasMore,
            perPage,
        },
    };
}
async function withTransaction(fn) {
    return prisma_1.prisma.$transaction(fn);
}
//# sourceMappingURL=database.js.map