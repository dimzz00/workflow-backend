import { tenantRepository } from './tenant.repository';
import { authRepository } from '../auth/auth.repository';
import { NotFoundError, ConflictError, AuthorizationError } from '../../shared/errors';
import type { TenantResponse, MemberResponse } from './tenant.types';
import type { UpdateTenantInput, InviteMemberInput } from './tenant.schema';

export const tenantService = {
  async getTenant(tenantId: string): Promise<TenantResponse> {
    const tenant = await tenantRepository.findById(tenantId);
    if (!tenant) throw new NotFoundError('Tenant not found');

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

  async updateTenant(
    tenantId: string,
    userId: string,
    input: UpdateTenantInput,
  ): Promise<TenantResponse> {
    const membership = await tenantRepository.getMembership(tenantId, userId);
    if (!membership || membership.role !== 'admin') {
      throw new AuthorizationError('Only admins can update tenant settings');
    }

    const tenant = await tenantRepository.update(tenantId, input);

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

  async listMembers(tenantId: string): Promise<MemberResponse[]> {
    const memberships = await tenantRepository.listMembers(tenantId);

    return memberships.map((m) => ({
      id: m.id,
      userId: m.user.id,
      email: m.user.email,
      name: m.user.name,
      role: m.role,
      joinedAt: m.joinedAt.toISOString(),
    }));
  },

  async inviteMember(
    tenantId: string,
    userId: string,
    input: InviteMemberInput,
  ): Promise<MemberResponse> {
    const membership = await tenantRepository.getMembership(tenantId, userId);
    if (!membership || membership.role !== 'admin') {
      throw new AuthorizationError('Only admins can invite members');
    }

    const invitedUser = await authRepository.findByEmail(input.email);
    if (!invitedUser) {
      throw new NotFoundError('User with this email not found');
    }

    const existing = await tenantRepository.getMembership(tenantId, invitedUser.id);
    if (existing) {
      throw new ConflictError('User is already a member of this tenant');
    }

    const result = await tenantRepository.addMember({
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

  async removeMember(tenantId: string, requesterId: string, targetUserId: string): Promise<void> {
    if (requesterId === targetUserId) {
      throw new AuthorizationError('Cannot remove yourself from the tenant');
    }

    const membership = await tenantRepository.getMembership(tenantId, requesterId);
    if (!membership || membership.role !== 'admin') {
      throw new AuthorizationError('Only admins can remove members');
    }

    await tenantRepository.removeMember(tenantId, targetUserId);
  },
};
