import {
  CustomerLevel,
  CustomerSource,
  CustomerStatus,
  OrderStatus,
  PlanStatus,
  PrismaClient,
  ProductStatus,
  SubscriptionStatus,
  TenantStatus,
  UserRole,
  UserStatus,
} from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('123456', 10);

  // 清空业务数据（演示环境重建多租户）
  await prisma.subscription.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.followRecord.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.product.deleteMany();
  await prisma.salesProfile.deleteMany();
  await prisma.operationLog.deleteMany();
  await prisma.user.deleteMany();
  await prisma.tenant.deleteMany();
  await prisma.plan.deleteMany();

  // ========== 套餐 ==========
  const freePlan = await prisma.plan.create({
    data: {
      name: '免费版',
      description: '适合个人试用，基础客户管理',
      price: 0,
      customerLimit: 50,
      userLimit: 3,
      status: PlanStatus.ACTIVE,
    },
  });

  const proPlan = await prisma.plan.create({
    data: {
      name: '专业版',
      description: '适合成长型团队，完整 CRM 能力',
      price: 2999,
      customerLimit: 2000,
      userLimit: 20,
      status: PlanStatus.ACTIVE,
    },
  });

  const flagshipPlan = await prisma.plan.create({
    data: {
      name: '旗舰版',
      description: '适合中大型企业，更高配额与扩展能力',
      price: 9999,
      customerLimit: 20000,
      userLimit: 100,
      status: PlanStatus.ACTIVE,
    },
  });

  const startAt = new Date();
  const endAt = new Date();
  endAt.setFullYear(endAt.getFullYear() + 1);

  // ========== 租户 A：88bi8科技 ==========
  const tenantA = await prisma.tenant.create({
    data: {
      name: '88bi8科技',
      contactName: '王总',
      contactPhone: '13800000000',
      status: TenantStatus.ACTIVE,
      subscription: {
        create: {
          planId: proPlan.id,
          startAt,
          endAt,
          status: SubscriptionStatus.ACTIVE,
        },
      },
    },
  });

  const adminA = await prisma.user.create({
    data: {
      tenantId: tenantA.id,
      username: 'admin',
      password: passwordHash,
      name: '系统管理员',
      phone: '13800000000',
      role: UserRole.ADMIN,
      status: UserStatus.ACTIVE,
    },
  });

  const salesA = await prisma.user.create({
    data: {
      tenantId: tenantA.id,
      username: 'sales',
      password: passwordHash,
      name: '销售专员',
      phone: '13800000002',
      role: UserRole.SALES,
      status: UserStatus.ACTIVE,
      salesProfile: {
        create: {
          tenantId: tenantA.id,
          department: '销售一部',
        },
      },
    },
  });

  const customerA = await prisma.customer.create({
    data: {
      tenantId: tenantA.id,
      name: '张三',
      phone: '13810000001',
      source: CustomerSource.WECHAT,
      level: CustomerLevel.A,
      status: CustomerStatus.FOLLOWING,
      ownerId: salesA.id,
      followRecords: {
        create: {
          tenantId: tenantA.id,
          content: '租户A种子客户：张三',
          operatorId: adminA.id,
        },
      },
    },
  });

  const productA = await prisma.product.create({
    data: {
      tenantId: tenantA.id,
      name: '企业会员套餐',
      price: 3999,
      stock: 999,
      status: ProductStatus.ON_SALE,
    },
  });

  await prisma.order.create({
    data: {
      tenantId: tenantA.id,
      orderNo: 'A202607280001',
      customerId: customerA.id,
      salesId: salesA.id,
      amount: 3999,
      status: OrderStatus.COMPLETED,
      items: {
        create: {
          productId: productA.id,
          quantity: 1,
          price: 3999,
        },
      },
    },
  });

  // ========== 租户 B：测试公司 ==========
  const tenantB = await prisma.tenant.create({
    data: {
      name: '测试公司',
      contactName: '李总',
      contactPhone: '13900000000',
      status: TenantStatus.ACTIVE,
    },
  });

  const adminB = await prisma.user.create({
    data: {
      tenantId: tenantB.id,
      username: 'testadmin',
      password: passwordHash,
      name: '测试管理员',
      phone: '13900000000',
      role: UserRole.ADMIN,
      status: UserStatus.ACTIVE,
    },
  });

  const customerB = await prisma.customer.create({
    data: {
      tenantId: tenantB.id,
      name: '赵六',
      phone: '13910000001',
      source: CustomerSource.AD,
      level: CustomerLevel.B,
      status: CustomerStatus.POTENTIAL,
      ownerId: adminB.id,
      followRecords: {
        create: {
          tenantId: tenantB.id,
          content: '租户B种子客户：赵六',
          operatorId: adminB.id,
        },
      },
    },
  });

  await prisma.product.create({
    data: {
      tenantId: tenantB.id,
      name: '测试产品',
      price: 1999,
      stock: 100,
      status: ProductStatus.ON_SALE,
    },
  });

  await prisma.subscription.create({
    data: {
      tenantId: tenantB.id,
      planId: freePlan.id,
      startAt,
      endAt,
      status: SubscriptionStatus.ACTIVE,
    },
  });

  console.log('Multi-tenant seed completed');
  console.log(`  Plans: 免费版/${freePlan.id}, 专业版/${proPlan.id}, 旗舰版/${flagshipPlan.id}`);
  console.log(`  Tenant A: ${tenantA.name} id=${tenantA.id} -> 专业版`);
  console.log(`    admin / 123456  id=${adminA.id}`);
  console.log(`    sales / 123456  id=${salesA.id}`);
  console.log(`    customer 张三 id=${customerA.id}, order 3999`);
  console.log(`  Tenant B: ${tenantB.name} id=${tenantB.id} -> 免费版`);
  console.log(`    testadmin / 123456 id=${adminB.id}`);
  console.log(`    customer 赵六 id=${customerB.id}`);
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
