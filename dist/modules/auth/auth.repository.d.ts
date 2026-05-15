export declare const authRepository: {
    findByEmail(email: string): Promise<({
        memberships: ({
            tenant: {
                id: string;
                name: string;
                isActive: boolean;
                createdAt: Date;
                updatedAt: Date;
                slug: string;
                plan: import(".prisma/client").$Enums.TenantPlan;
                settings: import("@prisma/client/runtime/library").JsonValue;
            };
        } & {
            id: string;
            role: import(".prisma/client").$Enums.MemberRole;
            joinedAt: Date;
            tenantId: string;
            userId: string;
        })[];
    } & {
        passwordHash: string;
        id: string;
        email: string;
        name: string;
        avatarUrl: string | null;
        isActive: boolean;
        lastLoginAt: Date | null;
        createdAt: Date;
        updatedAt: Date;
    }) | null>;
    findById(id: string): Promise<({
        memberships: ({
            tenant: {
                id: string;
                name: string;
                isActive: boolean;
                createdAt: Date;
                updatedAt: Date;
                slug: string;
                plan: import(".prisma/client").$Enums.TenantPlan;
                settings: import("@prisma/client/runtime/library").JsonValue;
            };
        } & {
            id: string;
            role: import(".prisma/client").$Enums.MemberRole;
            joinedAt: Date;
            tenantId: string;
            userId: string;
        })[];
    } & {
        passwordHash: string;
        id: string;
        email: string;
        name: string;
        avatarUrl: string | null;
        isActive: boolean;
        lastLoginAt: Date | null;
        createdAt: Date;
        updatedAt: Date;
    }) | null>;
    create(data: {
        name: string;
        email: string;
        passwordHash: string;
    }): Promise<{
        passwordHash: string;
        id: string;
        email: string;
        name: string;
        avatarUrl: string | null;
        isActive: boolean;
        lastLoginAt: Date | null;
        createdAt: Date;
        updatedAt: Date;
    }>;
    createMembership(data: {
        userId: string;
        tenantId: string;
        role: string;
    }): Promise<{
        id: string;
        role: import(".prisma/client").$Enums.MemberRole;
        joinedAt: Date;
        tenantId: string;
        userId: string;
    }>;
    saveRefreshToken(data: {
        userId: string;
        tokenHash: string;
        expiresAt: Date;
    }): Promise<{
        id: string;
        createdAt: Date;
        userId: string;
        tokenHash: string;
        expiresAt: Date;
        revoked: boolean;
    }>;
    findRefreshToken(tokenHash: string): Promise<{
        id: string;
        createdAt: Date;
        userId: string;
        tokenHash: string;
        expiresAt: Date;
        revoked: boolean;
    } | null>;
    revokeRefreshToken(id: string): Promise<{
        id: string;
        createdAt: Date;
        userId: string;
        tokenHash: string;
        expiresAt: Date;
        revoked: boolean;
    }>;
    revokeUserRefreshTokens(userId: string): Promise<import(".prisma/client").Prisma.BatchPayload>;
};
//# sourceMappingURL=auth.repository.d.ts.map