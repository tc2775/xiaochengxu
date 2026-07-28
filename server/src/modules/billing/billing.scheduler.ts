import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { BillingService } from './billing.service';

@Injectable()
export class BillingScheduler {
  private readonly logger = new Logger(BillingScheduler.name);

  constructor(private readonly billingService: BillingService) {}

  @Cron(CronExpression.EVERY_DAY_AT_2AM)
  async handleExpireSubscriptions() {
    const result = await this.billingService.expireDueSubscriptions();
    this.logger.log(
      `订阅到期检查: 检查订阅数量=${result.checked}, 更新EXPIRED数量=${result.expired}, 新建续费订单数量=${result.renewalOrdersCreated}, 跳过重复订单数量=${result.renewalOrdersSkipped}`,
    );
  }

  @Cron(CronExpression.EVERY_HOUR)
  async handleCloseExpiredPurchaseOrders() {
    const result = await this.billingService.closeExpiredPurchaseOrders();
    this.logger.log(
      `关闭超时购买订单: 检查时间=${result.checkedAt.toISOString()}, 关闭订单数量=${result.closed}`,
    );
  }
}
