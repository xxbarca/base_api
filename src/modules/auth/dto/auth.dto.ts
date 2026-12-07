import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({
    example: '18455667788',
    description: '管理员登录手机号',
  })
  @IsString()
  @Matches(/^1[3-9]\d{9}$/, { message: '请输入正确的 11 位手机号' })
  phone!: string;

  @ApiProperty({ example: 'admin123', description: '登录密码' })
  @IsString()
  @MinLength(6, { message: '密码至少 6 位' })
  password!: string;
}
