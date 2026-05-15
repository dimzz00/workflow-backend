import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  console.log('Seeding database...');

  const passwordHash = await bcrypt.hash('password123', 12);

  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@flowforge.io' },
    update: {},
    create: {
      email: 'admin@flowforge.io',
      name: 'Admin User',
      passwordHash,
    },
  });

  const editorUser = await prisma.user.upsert({
    where: { email: 'editor@flowforge.io' },
    update: {},
    create: {
      email: 'editor@flowforge.io',
      name: 'Editor User',
      passwordHash,
    },
  });

  const viewerUser = await prisma.user.upsert({
    where: { email: 'viewer@flowforge.io' },
    update: {},
    create: {
      email: 'viewer@flowforge.io',
      name: 'Viewer User',
      passwordHash,
    },
  });

  const tenant = await prisma.tenant.upsert({
    where: { slug: 'flowforge-demo' },
    update: {},
    create: {
      name: 'FlowForge Demo',
      slug: 'flowforge-demo',
      plan: 'pro',
      settings: { timezone: 'UTC', maxWorkflows: 50 },
    },
  });

  await prisma.tenantMembership.upsert({
    where: { tenantId_userId: { tenantId: tenant.id, userId: adminUser.id } },
    update: {},
    create: { tenantId: tenant.id, userId: adminUser.id, role: 'admin' },
  });

  await prisma.tenantMembership.upsert({
    where: { tenantId_userId: { tenantId: tenant.id, userId: editorUser.id } },
    update: {},
    create: { tenantId: tenant.id, userId: editorUser.id, role: 'editor' },
  });

  await prisma.tenantMembership.upsert({
    where: { tenantId_userId: { tenantId: tenant.id, userId: viewerUser.id } },
    update: {},
    create: { tenantId: tenant.id, userId: viewerUser.id, role: 'viewer' },
  });

  const sampleWorkflow = await prisma.workflow.upsert({
    where: { id: '00000000-0000-0000-0000-000000000001' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000001',
      tenantId: tenant.id,
      name: 'Sample Workflow',
      description: 'A sample workflow for demonstration',
      status: 'active',
      createdById: adminUser.id,
    },
  });

  await prisma.workflowStep.upsert({
    where: { id: '00000000-0000-0000-0000-000000000010' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000010',
      workflowId: sampleWorkflow.id,
      type: 'trigger',
      label: 'Webhook Trigger',
      config: { method: 'POST', path: '/webhook' },
      position: { x: 100, y: 100 },
      dependencies: [],
    },
  });

  console.log('Seed completed successfully');
  console.log('  Tenant: flowforge-demo');
  console.log('  Admin:  admin@flowforge.io / password123');
  console.log('  Editor: editor@flowforge.io / password123');
  console.log('  Viewer: viewer@flowforge.io / password123');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
