import {
  PlanStatus,
  PrismaClient,
  SubscriptionStatus,
} from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const plans = [
    {
      name: '免费版',
      description: '适合个人试用，基础客户管理',
      price: 0,
      customerLimit: 50,
      userLimit: 3,
    },
    {
      name: '专业版',
      description: '适合成长型团队，完整 CRM 能力',
      price: 2999,
      customerLimit: 2000,
      userLimit: 20,
    },
    {
      name: '旗舰版',
      description: '适合中大型企业，更高配额与扩展能力',
      price: 9999,
      customerLimit: 20000,
      userLimit: 100,
    },
  ];

  const created: Record<string, { id: number; name: string }> = {};
  for (const plan of plans) {
    const row = await prisma.plan.upsert({
      where: { name: plan.name },
      update: { ...plan, status: PlanStatus.ACTIVE },
      create: { ...plan, status: PlanStatus.ACTIVE },
    });
    created[plan.name] = row;
    console.log(`plan ok: ${row.name} id=${row.id}`);
  }

  const startAt = new Date();
  const endAt = new Date();
  endAt.setFullYear(endAt.getFullYear() + 1);

  const tenantA = await prisma.tenant.findFirst({ where: { name: '88bi8科技' } });
  const tenantB = await prisma.tenant.findFirst({ where: { name: '测试公司' } });

  if (tenantA) {
    await prisma.subscription.upsert({
      where: { tenantId: tenantA.id },
      update: {
        planId: created['专业版'].id,
        startAt,
        endAt,
        status: SubscriptionStatus.ACTIVE,
      },
      create: {
        tenantId: tenantA.id,
        planId: created['专业版'].id,
        startAt,
        endAt,
        status: SubscriptionStatus.ACTIVE,
      },
    });
    console.log(`bound tenant A(${tenantA.id}) -> 专业版`);
  } else {
    console.log('tenant 88bi8科技 not found');
  }

  if (tenantB) {
    await prisma.subscription.upsert({
      where: { tenantId: tenantB.id },
      update: {
        planId: created['免费版'].id,
        startAt,
        endAt,
        status: SubscriptionStatus.ACTIVE,
      },
      create: {
        tenantId: tenantB.id,
        planId: created['免费版'].id,
        startAt,
        endAt,
        status: SubscriptionStatus.ACTIVE,
      },
    });
    console.log(`bound tenant B(${tenantB.id}) -> 免费版`);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
