export declare const tenantRepository: {
    findById(id: string): Promise<{
        id: string;
        name: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        slug: string;
        plan: import(".prisma/client").$Enums.TenantPlan;
        settings: import("@prisma/client/runtime/library").JsonValue;
    } | null>;
    findBySlug(slug: string): Promise<{
        id: string;
        name: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        slug: string;
        plan: import(".prisma/client").$Enums.TenantPlan;
        settings: import("@prisma/client/runtime/library").JsonValue;
    } | null>;
    create(data: {
        name: string;
        slug: string;
    }): Promise<{
        id: string;
        name: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        slug: string;
        plan: import(".prisma/client").$Enums.TenantPlan;
        settings: import("@prisma/client/runtime/library").JsonValue;
    }>;
    update(id: string, data: {
        name?: string;
        settings?: Record<string, unknown>;
    }): Promise<{
        id: string;
        name: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        slug: string;
        plan: import(".prisma/client").$Enums.TenantPlan;
        settings: import("@prisma/client/runtime/library").JsonValue;
    }>;
    listMembers(tenantId: string): Promise<({
        user: {
            id: string;
            email: string;
            name: string;
        };
    } & {
        id: string;
        role: import(".prisma/client").$Enums.MemberRole;
        joinedAt: Date;
        tenantId: string;
        userId: string;
    })[]>;
    addMember(data: {
        tenantId: string;
        userId: string;
        role: string;
    }): Promise<{
        user: {
            id: string;
            email: string;
            name: string;
        };
    } & {
        id: string;
        role: import(".prisma/client").$Enums.MemberRole;
        joinedAt: Date;
        tenantId: string;
        userId: string;
    }>;
    removeMember(tenantId: string, userId: string): Promise<{
        id: string;
        role: import(".prisma/client").$Enums.MemberRole;
        joinedAt: Date;
        tenantId: string;
        userId: string;
    }>;
    getMembership(tenantId: string, userId: string): Promise<{
        id: string;
        role: import(".prisma/client").$Enums.MemberRole;
        joinedAt: Date;
        tenantId: string;
        userId: string;
    } | null>;
};
//# sourceMappingURL=tenant.repository.d.ts.map