import { prisma } from '../../lib/prisma';

export const apiKeyRepository = {
  async create(data: {
    tenantId: string;
    name: string;
    keyHash: string;
    prefix: string;
    createdBy: string;
    expiresAt?: Date;
  }) {
    return prisma.apiKey.create({ data });
  },

  async findById(id: string) {
    return prisma.apiKey.findUnique({ where: { id } });
  },

  async findByTenant(tenantId: string, isActive?: boolean) {
    const where: Record<string, unknown> = { tenantId };
    if (isActive !== undefined) where.isActive = isActive;

    return prisma.apiKey.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  },

  async findByKeyHash(keyHash: string) {
    return prisma.apiKey.findFirst({
      where: { keyHash, isActive: true },
      select: {
        id: true,
        tenantId: true,
        expiresAt: true,
        isActive: true,
      },
    });
  },

  async delete(id: string) {
    return prisma.apiKey.delete({ where: { id } });
  },

  async updateLastUsed(id: string) {
    return prisma.apiKey.update({
      where: { id },
      data: { lastUsedAt: new Date() },
    });
  },
};
