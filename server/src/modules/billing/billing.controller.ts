import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { getCurrentTenantId } from '../../common/utils/tenant-scope';
import type { AuthUserPayload } from '../auth/auth.service';
import { BillingService } from './billing.service';
import { CreateBillingOrderDto } from './dto/create-billing-order.dto';
import { UpdateAutoRenewDto } from './dto/update-auto-renew.dto';
import { QuotaService } from './quota.service';

@Controller('billing')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.MANAGER)
export class BillingController {
  constructor(
    private readonly billingService: BillingService,
    private readonly quotaService: QuotaService,
  ) {}

  @Get('plans')
  listPlans() {
    return this.billingService.listPlans();
  }

  @Get('current')
  current(@CurrentUser() user: AuthUserPayload) {
    return this.billingService.current(user);
  }

  @Get('summary')
  @Roles(
    UserRole.ADMIN,
    UserRole.MANAGER,
    UserRole.SALES,
    UserRole.SERVICE,
  )
  summary(@CurrentUser() user: AuthUserPayload) {
    return this.billingService.getSummary(user);
  }

  @Put('subscription/auto-renew')
  @Roles(UserRole.ADMIN)
  updateAutoRenew(
    @CurrentUser() user: AuthUserPayload,
    @Body() dto: UpdateAutoRenewDto,
  ) {
    return this.billingService.updateAutoRenew(user, dto.enabled);
  }

  @Post('subscription/check-expiration')
  @Roles(UserRole.ADMIN)
  checkExpiration(@CurrentUser() user: AuthUserPayload) {
    return this.billingService.checkExpiration(user);
  }

  @Get('quota')
  quota(@CurrentUser() user: AuthUserPayload) {
    return this.quotaService.getQuota(getCurrentTenantId(user));
  }

  @Post('orders')
  @Roles(UserRole.ADMIN)
  createOrder(
    @CurrentUser() user: AuthUserPayload,
    @Body() dto: CreateBillingOrderDto,
  ) {
    return this.billingService.createOrder(user, dto);
  }

  @Get('orders')
  @Roles(UserRole.ADMIN)
  listOrders(@CurrentUser() user: AuthUserPayload) {
    return this.billingService.listOrders(user);
  }

  @Get('orders/:id')
  @Roles(UserRole.ADMIN)
  getOrder(
    @CurrentUser() user: AuthUserPayload,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.billingService.getOrder(user, id);
  }

  @Post('orders/:id/pay')
  @Roles(UserRole.ADMIN)
  payOrder(
    @CurrentUser() user: AuthUserPayload,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.billingService.payOrder(user, id);
  }

  @Post('orders/:id/cancel')
  @Roles(UserRole.ADMIN)
  cancelOrder(
    @CurrentUser() user: AuthUserPayload,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.billingService.cancelOrder(user, id);
  }
}
