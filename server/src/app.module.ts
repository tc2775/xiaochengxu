import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerModule } from '@nestjs/throttler';
import configuration from './config/configuration';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { UserModule } from './modules/user/user.module';
import { CustomerModule } from './modules/customer/customer.module';
import { OrderModule } from './modules/order/order.module';
import { SalesModule } from './modules/sales/sales.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { TenantModule } from './modules/tenant/tenant.module';
import { SystemModule } from './modules/system/system.module';
import { BillingModule } from './modules/billing/billing.module';
import { HealthController } from './common/health/health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
    }),
    ScheduleModule.forRoot(),
    // Login rate limit defaults (applied only where ThrottlerGuard is used)
    ThrottlerModule.forRoot([
      {
        name: 'default',
        ttl: 60_000,
        limit: 5,
      },
    ]),
    PrismaModule,
    AuthModule,
    UserModule,
    TenantModule,
    SystemModule,
    BillingModule,
    CustomerModule,
    OrderModule,
    SalesModule,
    DashboardModule,
  ],
  controllers: [HealthController],
  providers: [],
})
export class AppModule {}
