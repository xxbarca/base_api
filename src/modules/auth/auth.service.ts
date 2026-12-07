import {
  HttpException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { AdminUser } from '@/modules/settings/entities/admin-user.entity';
import { Repository } from 'typeorm';
import { LoginLog } from '@/modules/settings/entities/login-log.entity';
import { LoginDto } from '@/modules/auth/dto/auth.dto';
import { verifyPassword } from '@/common/utils/password.util';
import {
  LOCK_DURATION_MS,
  MAX_LOGIN_FAILURES,
} from '@/modules/auth/auth.constants';
import { maskPhone } from '@/common/utils/mask.util';

export interface AuthProfile {
  /** 管理员 ID */
  id: string;
  /** 姓名 */
  name: string;
  /** 角色 */
  role: string;
  /** 脱敏手机号 */
  phone: string;
  /** 账号状态 */
  status: 'on' | 'off';
  /** 最近登录时间 */
  lastLoginAt: Date | null;
  /** 是否超级管理员 */
  isSuperAdmin: boolean;
}

export interface LoginResult {
  /** 服务端签发的 JWT */
  token: string;
  /** 当前管理员资料 */
  admin: AuthProfile;
}

/** 登录日志需要的客户端信息。 */
export interface ClientMeta {
  /** 客户端 IP */
  ip: string;
  /** 浏览器 User-Agent */
  device: string;
}

/** JWT 载荷。 */
interface AuthPayload {
  /** 管理员 ID */
  sub: string;
  /** 角色快照 */
  role: string;
  /** 会话版本 */
  tv: number;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly jwtService: JwtService,
    @InjectRepository(AdminUser) private readonly admins: Repository<AdminUser>,
    @InjectRepository(LoginLog)
    private readonly loginLogs: Repository<LoginLog>,
  ) {}

  async login(dto: LoginDto, meta: ClientMeta): Promise<LoginResult> {
    const admin = await this.admins
      .createQueryBuilder('admin')
      .addSelect('admin.passwordHash')
      .where('admin.phone = :phone', { phone: dto.phone })
      .getOne();
    if (!admin) {
      await this.writeLog({
        adminId: null,
        meta,
        result: '手机号不存在',
        success: false,
      });
      throw new UnauthorizedException('手机号或密码不正确');
    }
    if (admin.status !== 'on') {
      await this.writeLog({
        adminId: admin.id,
        meta,
        result: '账号已停用',
        success: false,
      });
      throw new UnauthorizedException('账号已被停用，请联系超级管理员');
    }
    if (admin.lockedUntil && admin.lockedUntil.getTime() > Date.now()) {
      await this.writeLog({
        adminId: admin.id,
        meta,
        result: '账号锁定中',
        success: false,
      });
      throw new HttpException(
        {
          message: '账号已临时锁定，请 15 分钟后再试',
          lockedUntil: admin.lockedUntil.toISOString(),
        },
        423,
      );
    }
    if (!verifyPassword(dto.password, admin.passwordHash)) {
      const attempts = (admin.failedAttempts ?? 0) + 1;
      const locked = attempts >= MAX_LOGIN_FAILURES;
      admin.failedAttempts = attempts;
      if (locked) {
        admin.lockedUntil = new Date(Date.now() + LOCK_DURATION_MS);
      }
      await this.admins.save(admin);
      await this.writeLog({
        adminId: admin.id,
        meta,
        result: locked ? '密码错误 · 已锁定' : '密码错误',
        success: false,
      });
      if (locked) {
        throw new HttpException(
          {
            message: '连续失败 5 次，账号已锁定 15 分钟',
            lockedUntil: admin.lockedUntil?.toISOString(),
          },
          423,
        );
      }
      throw new UnauthorizedException('手机号或密码不正确');
    }

    admin.failedAttempts = 0;
    admin.lockedUntil = null;
    admin.lastLoginAt = new Date();
    await this.admins.save(admin);
    await this.writeLog({
      adminId: admin.id,
      meta,
      result: '登录成功',
      success: true,
    });
    const token = await this.signToken(admin);
    return { token, admin: this.toProfile(admin) };
  }

  private signToken(admin: AdminUser): Promise<string> {
    return this.jwtService.signAsync({
      sub: admin.id,
      role: admin.role,
      tv: admin.tokenVersion ?? 1,
    });
  }

  verifyToken(token: string): Promise<AuthPayload> {
    return this.jwtService.verifyAsync<AuthPayload>(token);
  }

  toProfile(admin: AdminUser): AuthProfile {
    return {
      id: admin.id,
      name: admin.name,
      role: admin.role,
      phone: maskPhone(admin.phone),
      status: admin.status,
      lastLoginAt: admin.lastLoginAt ?? null,
      // P1-06 引入 access-control 常量后改为 isSuperRole(admin.role)
      isSuperAdmin: admin.role === '超级管理员',
    };
  }

  private async writeLog(input: {
    adminId: string | null;
    meta: ClientMeta;
    result: string;
    success: boolean;
  }): Promise<void> {
    try {
      await this.loginLogs.save(
        this.loginLogs.create({
          adminId: input.adminId,
          ip: input.meta.ip,
          device: input.meta.device,
          result: input.result,
          success: input.success,
        }),
      );
    } catch (error) {
      this.logger.warn(
        `登录日志写入失败：${(error as Error).message}`,
        AuthService.name,
      );
    }
  }
}
