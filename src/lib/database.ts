import { prisma } from './prisma';

export type PrismaTransaction = Omit<
  typeof prisma,
  '$connect' | '$disconnect' | '$on' | '$transaction' | '$use' | '$extends'
>;

export function buildTenantWhere(
  tenantId: string,
  additionalWhere?: Record<string, unknown>,
): Record<string, unknown> {
  return { ...(additionalWhere || {}), tenantId };
}

export function buildPaginationArgs(args: {
  cursor?: string;
  perPage?: number;
}): { take: number; skip?: number; cursor?: { id: string } } {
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

export function formatPaginatedResponse<T>(
  items: T[],
  perPage: number,
): {
  data: T[];
  meta: { nextCursor: string | null; hasMore: boolean; perPage: number; total?: number };
} {
  const hasMore = items.length > perPage;
  const data = hasMore ? items.slice(0, perPage) : items;
  return {
    data,
    meta: {
      nextCursor: hasMore && data.length > 0 ? (data[data.length - 1] as { id: string }).id : null,
      hasMore,
      perPage,
    },
  };
}

export async function withTransaction<T>(
  fn: (tx: PrismaTransaction) => Promise<T>,
): Promise<T> {
  return prisma.$transaction(fn);
}
