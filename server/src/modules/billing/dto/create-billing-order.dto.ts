import { Type } from 'class-transformer';
import { IsInt, Min } from 'class-validator';

export class CreateBillingOrderDto {
  @Type(() => Number)
  @IsInt({ message: 'planId 必须为整数' })
  @Min(1, { message: 'planId 不合法' })
  planId!: number;
}
