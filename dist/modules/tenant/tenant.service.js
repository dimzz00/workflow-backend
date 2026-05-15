"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.tenantService = void 0;
const tenant_repository_1 = require("./tenant.repository");
const auth_repository_1 = require("../auth/auth.repository");
const errors_1 = require("../../shared/errors");
exports.tenantService = {
    async getTenant(tenantId) {
        const tenant = await tenant_repository_1.tenantRepository.findById(tenantId);
        if (!tenant)
            throw new errors_1.NotFoundError('Tenant not found');
        return {
            id: tenant.id,
            name: tenant.name,
            slug: tenant.slug,
            plan: tenant.plan,
            isActive: tenant.isActive,
            createdAt: tenant.createdAt.toISOString(),
            updatedAt: tenant.updatedAt.toISOString(),
        };
    },
    async updateTenant(tenantId, userId, input) {
        const membership = await tenant_repository_1.tenantRepository.getMembership(tenantId, userId);
        if (!membership || membership.role !== 'admin') {
            throw new errors_1.AuthorizationError('Only admins can update tenant settings');
        }
        const tenant = await tenant_repository_1.tenantRepository.update(tenantId, input);
        return {
            id: tenant.id,
            name: tenant.name,
            slug: tenant.slug,
            plan: tenant.plan,
            isActive: tenant.isActive,
            createdAt: tenant.createdAt.toISOString(),
            updatedAt: tenant.updatedAt.toISOString(),
        };
    },
    async listMembers(tenantId) {
        const memberships = await tenant_repository_1.tenantRepository.listMembers(tenantId);
        return memberships.map((m) => ({
            id: m.id,
            userId: m.user.id,
            email: m.user.email,
            name: m.user.name,
            role: m.role,
            joinedAt: m.joinedAt.toISOString(),
        }));
    },
    async inviteMember(tenantId, userId, input) {
        const membership = await tenant_repository_1.tenantRepository.getMembership(tenantId, userId);
        if (!membership || membership.role !== 'admin') {
            throw new errors_1.AuthorizationError('Only admins can invite members');
        }
        const invitedUser = await auth_repository_1.authRepository.findByEmail(input.email);
        if (!invitedUser) {
            throw new errors_1.NotFoundError('User with this email not found');
        }
        const existing = await tenant_repository_1.tenantRepository.getMembership(tenantId, invitedUser.id);
        if (existing) {
            throw new errors_1.ConflictError('User is already a member of this tenant');
        }
        const result = await tenant_repository_1.tenantRepository.addMember({
            tenantId,
            userId: invitedUser.id,
            role: input.role,
        });
        return {
            id: result.id,
            userId: result.user.id,
            email: result.user.email,
            name: result.user.name,
            role: result.role,
            joinedAt: result.joinedAt.toISOString(),
        };
    },
    async removeMember(tenantId, requesterId, targetUserId) {
        if (requesterId === targetUserId) {
            throw new errors_1.AuthorizationError('Cannot remove yourself from the tenant');
        }
        const membership = await tenant_repository_1.tenantRepository.getMembership(tenantId, requesterId);
        if (!membership || membership.role !== 'admin') {
            throw new errors_1.AuthorizationError('Only admins can remove members');
        }
        await tenant_repository_1.tenantRepository.removeMember(tenantId, targetUserId);
    },
};
//# sourceMappingURL=tenant.service.js.map