import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateFollowDto {
  @IsString()
  @IsNotEmpty({ message: '跟进内容不能为空' })
  @MinLength(2, { message: '跟进内容至少 2 个字' })
  @MaxLength(500, { message: '跟进内容不能超过 500 字' })
  content!: string;
}
