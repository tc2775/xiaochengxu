import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import type { AuthUserPayload } from '../auth/auth.service';
import { CreateSystemUserDto } from './dto/create-system-user.dto';
import { OperationLogQueryDto } from './dto/operation-log-query.dto';
import { SystemUserListQueryDto } from './dto/user-list-query.dto';
import { UpdateSystemTenantDto } from './dto/update-system-tenant.dto';
import { UpdateSystemUserDto } from './dto/update-system-user.dto';
import { SystemService } from './system.service';

@Controller('system')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class SystemController {
  constructor(private readonly systemService: SystemService) {}

  @Get('tenant')
  getTenant(@CurrentUser() user: AuthUserPayload) {
    return this.systemService.getTenant(user);
  }

  @Put('tenant')
  updateTenant(
    @CurrentUser() user: AuthUserPayload,
    @Body() dto: UpdateSystemTenantDto,
  ) {
    return this.systemService.updateTenant(user, dto);
  }

  @Get('users')
  listUsers(
    @CurrentUser() user: AuthUserPayload,
    @Query() query: SystemUserListQueryDto,
  ) {
    return this.systemService.listUsers(user, query);
  }

  @Post('users')
  createUser(
    @CurrentUser() user: AuthUserPayload,
    @Body() dto: CreateSystemUserDto,
  ) {
    return this.systemService.createUser(user, dto);
  }

  @Get('users/:id')
  getUser(
    @CurrentUser() user: AuthUserPayload,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.systemService.getUser(user, id);
  }

  @Put('users/:id')
  updateUser(
    @CurrentUser() user: AuthUserPayload,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateSystemUserDto,
  ) {
    return this.systemService.updateUser(user, id, dto);
  }

  @Get('roles')
  listRoles() {
    return this.systemService.listRoles();
  }

  @Get('logs')
  listLogs(
    @CurrentUser() user: AuthUserPayload,
    @Query() query: OperationLogQueryDto,
  ) {
    return this.systemService.listLogs(user, query);
  }
}
