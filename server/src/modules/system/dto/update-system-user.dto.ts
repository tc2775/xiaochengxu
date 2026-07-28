import {
  IsEnum,
  IsOptional,
  IsString,
  Matches,
} from 'class-validator';
import { UserRole, UserStatus } from '@prisma/client';

export class UpdateSystemUserDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  @Matches(/^1\d{10}$/, { message: '请输入正确的11位手机号' })
  phone?: string;

  @IsOptional()
  @IsEnum(UserRole, { message: '角色不合法' })
  role?: UserRole;

  @IsOptional()
  @IsEnum(UserStatus, { message: '状态不合法' })
  status?: UserStatus;
}
