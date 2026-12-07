import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Body, Controller, HttpCode, Post, Req, Res } from '@nestjs/common';
import { AuthService, ClientMeta } from '@/modules/auth/auth.service';
import { Public } from '@/common/decorators/public.decorator';
import { LoginDto } from '@/modules/auth/dto/auth.dto';
import type { Request, Response } from 'express';
import {
  ADMIN_SESSION_COOKIE,
  SESSION_MAX_AGE_MS,
} from '@/modules/auth/auth.constants';

@ApiTags('认证')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('login')
  @HttpCode(200)
  @ApiOperation({
    summary: '手机号密码登录',
    description: '登录成功后通过 HttpOnly Cookie 下发 8 小时会话。',
  })
  async login(
    @Body() dto: LoginDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.authService.login(dto, clientMeta(request));
    response.cookie(ADMIN_SESSION_COOKIE, result.token, sessionCookieOptions());
    return {
      admin: result.admin,
    };
  }
}

function clientMeta(request: Request): ClientMeta {
  const forwarded = request.headers['x-forwarded-for'];
  const ip =
    (Array.isArray(forwarded) ? forwarded[0] : forwarded?.split(',')[0]) ??
    request.ip ??
    request.socket.remoteAddress ??
    '';
  return {
    ip: String(ip).trim().slice(0, 60),
    device: String(request.headers['user-agent'] ?? '')
      .trim()
      .slice(0, 120),
  };
}

/**
 * 会话 Cookie 配置：仅服务端可读、同站请求携带，生产环境强制 HTTPS。
 */
export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure:
      process.env.NODE_ENV === 'production' ||
      process.env.COOKIE_SECURE === 'true',
    path: '/',
    maxAge: SESSION_MAX_AGE_MS,
  };
}
