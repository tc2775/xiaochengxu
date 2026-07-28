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
import { CustomerService } from './customer.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { CreateFollowDto } from './dto/create-follow.dto';
import { CustomerListQueryDto } from './dto/customer-list-query.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';

@Controller('customer')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.MANAGER, UserRole.SALES, UserRole.SERVICE)
export class CustomerController {
  constructor(private readonly customerService: CustomerService) {}

  @Get('list')
  list(
    @Query() query: CustomerListQueryDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.customerService.list(query, user);
  }

  @Get(':id')
  detail(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.customerService.detail(id, user);
  }

  @Post('create')
  create(
    @Body() dto: CreateCustomerDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.customerService.create(dto, user);
  }

  @Post(':id/follow')
  addFollow(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateFollowDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.customerService.addFollow(id, dto.content, user);
  }

  @Put('update/:id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCustomerDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.customerService.update(id, dto, user);
  }

  @Delete('delete/:id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.customerService.remove(id, user);
  }
}
