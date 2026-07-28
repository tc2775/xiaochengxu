import { Controller, Get, UseGuards } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import type { AuthUserPayload } from '../auth/auth.service';
import { DashboardService } from './dashboard.service';

@Controller('dashboard')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.MANAGER)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('overview')
  overview(@CurrentUser() user: AuthUserPayload) {
    return this.dashboardService.overview(user);
  }

  @Get('sales-trend')
  salesTrend(@CurrentUser() user: AuthUserPayload) {
    return this.dashboardService.salesTrend(user);
  }

  @Get('customer-source')
  customerSource(@CurrentUser() user: AuthUserPayload) {
    return this.dashboardService.customerSource(user);
  }

  @Get('ranking')
  ranking(@CurrentUser() user: AuthUserPayload) {
    return this.dashboardService.ranking(user);
  }
}
