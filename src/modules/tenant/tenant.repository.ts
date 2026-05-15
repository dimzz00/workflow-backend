import { prisma } from '../../lib/prisma';

export const tenantRepository = {
  async findById(id: string) {
    return prisma.tenant.findUnique({ where: { id } });
  },

  async findBySlug(slug: string) {
    return prisma.tenant.findUnique({ where: { slug } });
  },

  async create(data: { name: string; slug: string }) {
    return prisma.tenant.create({ data });
  },

  async update(id: string, data: { name?: string; settings?: Record<string, unknown> }) {
    return prisma.tenant.update({
      where: { id },
      data: {
        ...(data.name ? { name: data.name } : {}),
        ...(data.settings ? { settings: data.settings as object } : {}),
      },
    });
  },

  async listMembers(tenantId: string) {
    return prisma.tenantMembership.findMany({
      where: { tenantId },
      include: { user: { select: { id: true, email: true, name: true } } },
      orderBy: { joinedAt: 'asc' },
    });
  },

  async addMember(data: {
    tenantId: string;
    userId: string;
    role: string;
  }) {
    return prisma.tenantMembership.create({
      data: {
        tenantId: data.tenantId,
        userId: data.userId,
        role: data.role as 'admin' | 'editor' | 'viewer',
      },
      include: { user: { select: { id: true, email: true, name: true } } },
    });
  },

  async removeMember(tenantId: string, userId: string) {
    return prisma.tenantMembership.delete({
      where: { tenantId_userId: { tenantId, userId } },
    });
  },

  async getMembership(tenantId: string, userId: string) {
    return prisma.tenantMembership.findUnique({
      where: { tenantId_userId: { tenantId, userId } },
    });
  },
};
