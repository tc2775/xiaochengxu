import { Module } from '@nestjs/common';
import { BillingModule } from '../billing/billing.module';
import { SystemController } from './system.controller';
import { SystemService } from './system.service';

@Module({
  imports: [BillingModule],
  controllers: [SystemController],
  providers: [SystemService],
  exports: [SystemService],
})
export class SystemModule {}
