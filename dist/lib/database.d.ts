import { prisma } from './prisma';
export type PrismaTransaction = Omit<typeof prisma, '$connect' | '$disconnect' | '$on' | '$transaction' | '$use' | '$extends'>;
export declare function buildTenantWhere(tenantId: string, additionalWhere?: Record<string, unknown>): Record<string, unknown>;
export declare function buildPaginationArgs(args: {
    cursor?: string;
    perPage?: number;
}): {
    take: number;
    skip?: number;
    cursor?: {
        id: string;
    };
};
export declare function formatPaginatedResponse<T>(items: T[], perPage: number): {
    data: T[];
    meta: {
        nextCursor: string | null;
        hasMore: boolean;
        perPage: number;
        total?: number;
    };
};
export declare function withTransaction<T>(fn: (tx: PrismaTransaction) => Promise<T>): Promise<T>;
//# sourceMappingURL=database.d.ts.map