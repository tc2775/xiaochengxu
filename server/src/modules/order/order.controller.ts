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
import { CreateOrderDto } from './dto/create-order.dto';
import { OrderListQueryDto } from './dto/order-list-query.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { OrderService } from './order.service';

@Controller('order')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.MANAGER, UserRole.SALES)
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @Get('list')
  list(
    @Query() query: OrderListQueryDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.orderService.list(query, user);
  }

  @Get('stats')
  stats(@CurrentUser() user: AuthUserPayload) {
    return this.orderService.stats(user);
  }

  @Get('products')
  products(@CurrentUser() user: AuthUserPayload) {
    return this.orderService.listProducts(user);
  }

  @Get('sales-users')
  salesUsers(@CurrentUser() user: AuthUserPayload) {
    return this.orderService.listSalesUsers(user);
  }

  @Get(':id')
  detail(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.orderService.detail(id, user);
  }

  @Post('create')
  create(
    @Body() dto: CreateOrderDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.orderService.create(dto, user);
  }

  @Put('update/:id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateOrderDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.orderService.update(id, dto, user);
  }

  @Delete('delete/:id')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.orderService.remove(id, user);
  }
}
