import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Min,
} from 'class-validator';
import {
  CustomerLevel,
  CustomerSource,
  CustomerStatus,
} from '@prisma/client';

export class CreateCustomerDto {
  @IsString()
  @IsNotEmpty({ message: '客户名称不能为空' })
  name!: string;

  @IsString()
  @IsNotEmpty({ message: '手机号不能为空' })
  @Matches(/^1\d{10}$/, { message: '请输入正确的11位手机号' })
  phone!: string;

  @IsEnum(CustomerSource, { message: '来源不合法' })
  source!: CustomerSource;

  @IsEnum(CustomerLevel, { message: '等级不合法' })
  level!: CustomerLevel;

  @IsEnum(CustomerStatus, { message: '状态不合法' })
  status!: CustomerStatus;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  ownerId?: number;
}
