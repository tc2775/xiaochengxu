import { Module } from '@nestjs/common';
import { BillingController } from './billing.controller';
import { BillingScheduler } from './billing.scheduler';
import { BillingService } from './billing.service';
import { QuotaService } from './quota.service';

@Module({
  controllers: [BillingController],
  providers: [BillingService, QuotaService, BillingScheduler],
  exports: [BillingService, QuotaService],
})
export class BillingModule {}
