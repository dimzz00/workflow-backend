"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.tenantRepository = void 0;
const prisma_1 = require("../../lib/prisma");
exports.tenantRepository = {
    async findById(id) {
        return prisma_1.prisma.tenant.findUnique({ where: { id } });
    },
    async findBySlug(slug) {
        return prisma_1.prisma.tenant.findUnique({ where: { slug } });
    },
    async create(data) {
        return prisma_1.prisma.tenant.create({ data });
    },
    async update(id, data) {
        return prisma_1.prisma.tenant.update({
            where: { id },
            data: {
                ...(data.name ? { name: data.name } : {}),
                ...(data.settings ? { settings: data.settings } : {}),
            },
        });
    },
    async listMembers(tenantId) {
        return prisma_1.prisma.tenantMembership.findMany({
            where: { tenantId },
            include: { user: { select: { id: true, email: true, name: true } } },
            orderBy: { joinedAt: 'asc' },
        });
    },
    async addMember(data) {
        return prisma_1.prisma.tenantMembership.create({
            data: {
                tenantId: data.tenantId,
                userId: data.userId,
                role: data.role,
            },
            include: { user: { select: { id: true, email: true, name: true } } },
        });
    },
    async removeMember(tenantId, userId) {
        return prisma_1.prisma.tenantMembership.delete({
            where: { tenantId_userId: { tenantId, userId } },
        });
    },
    async getMembership(tenantId, userId) {
        return prisma_1.prisma.tenantMembership.findUnique({
            where: { tenantId_userId: { tenantId, userId } },
        });
    },
};
//# sourceMappingURL=tenant.repository.js.map