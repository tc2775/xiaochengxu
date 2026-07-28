import { Controller, Get, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { getCurrentTenantId } from '../../common/utils/tenant-scope';
import type { AuthUserPayload } from '../auth/auth.service';
import { TenantService } from './tenant.service';

@Controller('tenant')
@UseGuards(JwtAuthGuard)
export class TenantController {
  constructor(private readonly tenantService: TenantService) {}

  @Get('profile')
  profile(@CurrentUser() user: AuthUserPayload) {
    return this.tenantService.profile(getCurrentTenantId(user));
  }
}
