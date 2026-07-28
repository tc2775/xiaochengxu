import {
  Body,
  Controller,
  Delete,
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
import { CreateSalesDto } from './dto/create-sales.dto';
import { SalesListQueryDto } from './dto/sales-list-query.dto';
import { UpdateSalesDto } from './dto/update-sales.dto';
import { SalesService } from './sales.service';

@Controller('sales')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.MANAGER)
export class SalesController {
  constructor(private readonly salesService: SalesService) {}

  @Get('list')
  list(
    @Query() query: SalesListQueryDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.salesService.list(query, user);
  }

  @Get('stats')
  stats(@CurrentUser() user: AuthUserPayload) {
    return this.salesService.stats(user);
  }

  @Get(':id')
  detail(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.salesService.detail(id, user);
  }

  @Post('create')
  @Roles(UserRole.ADMIN)
  create(
    @Body() dto: CreateSalesDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.salesService.create(dto, user);
  }

  @Put('update/:id')
  @Roles(UserRole.ADMIN)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateSalesDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.salesService.update(id, dto, user);
  }

  @Delete('delete/:id')
  @Roles(UserRole.ADMIN)
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.salesService.remove(id, user);
  }
}
