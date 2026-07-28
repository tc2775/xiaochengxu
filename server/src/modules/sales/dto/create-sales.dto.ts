import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';
import { UserStatus } from '@prisma/client';

export class CreateSalesDto {
  @IsString()
  @IsNotEmpty({ message: '用户名不能为空' })
  username!: string;

  @IsString()
  @MinLength(6, { message: '密码至少 6 位' })
  password!: string;

  @IsString()
  @IsNotEmpty({ message: '姓名不能为空' })
  name!: string;

  @IsString()
  @IsNotEmpty({ message: '手机号不能为空' })
  @Matches(/^1\d{10}$/, { message: '请输入正确的11位手机号' })
  phone!: string;

  @IsString()
  @IsNotEmpty({ message: '部门不能为空' })
  department!: string;

  @IsOptional()
  @IsEnum(UserStatus)
  status?: UserStatus;
}
