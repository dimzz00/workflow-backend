import type { TenantResponse, MemberResponse } from './tenant.types';
import type { UpdateTenantInput, InviteMemberInput } from './tenant.schema';
export declare const tenantService: {
    getTenant(tenantId: string): Promise<TenantResponse>;
    updateTenant(tenantId: string, userId: string, input: UpdateTenantInput): Promise<TenantResponse>;
    listMembers(tenantId: string): Promise<MemberResponse[]>;
    inviteMember(tenantId: string, userId: string, input: InviteMemberInput): Promise<MemberResponse>;
    removeMember(tenantId: string, requesterId: string, targetUserId: string): Promise<void>;
};
//# sourceMappingURL=tenant.service.d.ts.map