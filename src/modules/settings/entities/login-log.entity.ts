import { ApiProperty } from '@nestjs/swagger';
import { Column, Entity } from 'typeorm';
import { BaseEntity } from '@/common/entities/base.entity';

/**
 * 登录日志。
 *
 * 每次登录尝试都写一条，包括成功、密码错误、账号锁定、
 * 账号停用、退出登录等认证事件。
 */
@Entity('login_logs')
export class LoginLog extends BaseEntity {
  /**
   * 管理员 ID。
   *
   * 手机号不存在等无法定位账号的场景允许为 NULL；
   * 因此该字段可空，且没有外键约束。
   */
  @ApiProperty()
  @Column({ name: 'admin_id', type: 'varchar', length: 36, nullable: true })
  adminId?: string | null;

  /** 客户端 IP 地址。 */
  @ApiProperty()
  @Column({ length: 60, default: '' })
  ip!: string;

  /** 客户端设备信息，通常来自 User-Agent。 */
  @ApiProperty()
  @Column({ length: 120, default: '' })
  device!: string;

  /**
   * 登录结果描述。
   *
   * 例如“成功”“密码错误”“账号已锁定”“账号已停用”。
   */
  @ApiProperty()
  @Column({ length: 80, default: '成功' })
  result!: string;

  /** 本次登录是否成功；成功为 true，失败为 false。 */
  @ApiProperty()
  @Column({ type: 'boolean', default: true })
  success!: boolean;
}
