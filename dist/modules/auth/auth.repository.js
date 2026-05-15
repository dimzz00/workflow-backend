"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authRepository = void 0;
const prisma_1 = require("../../lib/prisma");
exports.authRepository = {
    async findByEmail(email) {
        return prisma_1.prisma.user.findUnique({
            where: { email },
            include: {
                memberships: {
                    take: 1,
                    include: { tenant: true },
                },
            },
        });
    },
    async findById(id) {
        return prisma_1.prisma.user.findUnique({
            where: { id },
            include: {
                memberships: {
                    include: { tenant: true },
                },
            },
        });
    },
    async create(data) {
        return prisma_1.prisma.user.create({ data });
    },
    async createMembership(data) {
        return prisma_1.prisma.tenantMembership.create({
            data: {
                userId: data.userId,
                tenantId: data.tenantId,
                role: data.role,
            },
        });
    },
    async saveRefreshToken(data) {
        return prisma_1.prisma.refreshToken.create({ data });
    },
    async findRefreshToken(tokenHash) {
        return prisma_1.prisma.refreshToken.findFirst({
            where: { tokenHash, revoked: false, expiresAt: { gte: new Date() } },
        });
    },
    async revokeRefreshToken(id) {
        return prisma_1.prisma.refreshToken.update({
            where: { id },
            data: { revoked: true },
        });
    },
    async revokeUserRefreshTokens(userId) {
        return prisma_1.prisma.refreshToken.updateMany({
            where: { userId, revoked: false },
            data: { revoked: true },
        });
    },
};
//# sourceMappingURL=auth.repository.js.map