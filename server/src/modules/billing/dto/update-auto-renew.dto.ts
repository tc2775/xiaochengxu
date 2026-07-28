import { IsBoolean } from 'class-validator';

export class UpdateAutoRenewDto {
  @IsBoolean({ message: 'enabled 必须为布尔值' })
  enabled!: boolean;
}
