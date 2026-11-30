import { ApiProperty } from '@nestjs/swagger';
import { Column, Entity } from 'typeorm';
import { BaseEntity } from '@/common/entities/base.entity';

/**
 * 后台管理员账号。
 *
 * 超级管理员默认拥有全部门店权限，不写 admin_user_stores 映射；
 * 门店管理员和运营通过 admin_user_stores 绑定门店。
 */
@Entity('admin_users')
export class AdminUser extends BaseEntity {
  /** 管理员姓名。 */
  @ApiProperty()
  @Column({ length: 60 })
  name!: string;

  /**
   * 管理员角色。
   *
   * 当前系统使用三种值：
   * 超级管理员 / 门店管理员 / 运营。
   */
  @ApiProperty({ enum: ['超级管理员', '门店管理员', '运营'] })
  @Column({ length: 30, default: '门店管理员' })
  role!: string;

  /** 登录手机号，全局唯一，同时作为登录账号。 */
  @ApiProperty()
  @Column({ length: 30, unique: true })
  phone!: string;

  /**
   * 密码哈希。
   *
   * select: false 表示普通查询默认不返回该列；
   * 登录、修改密码等需要校验密码的场景必须显式 addSelect。
   */
  @Column({ name: 'password_hash', length: 255, select: false })
  passwordHash!: string;

  /** 最后一次成功登录时间；从未登录过则为 NULL。 */
  @ApiProperty()
  @Column({ name: 'last_login_at', type: 'datetime', nullable: true })
  lastLoginAt?: Date | null;

  /** 账号状态：on 正常，off 停用；停用后不允许登录。 */
  @ApiProperty({ enum: ['on', 'off'] })
  @Column({ type: 'varchar', length: 12, default: 'on' })
  status!: 'on' | 'off';

  /** 连续登录失败次数；登录成功后清零。 */
  @Column({ name: 'failed_attempts', type: 'int', default: 0 })
  failedAttempts!: number;

  /** 账号锁定截止时间；NULL 表示未锁定，非 NULL 且未到期时拒绝登录。 */
  @Column({ name: 'locked_until', type: 'datetime', nullable: true })
  lockedUntil?: Date | null;

  /**
   * JWT 版本号。
   *
   * 修改密码、退出登录时递增；JWT 中携带旧版本号后，
   * 守卫比对失败，旧会话立即失效。
   */
  @Column({ name: 'token_version', type: 'int', default: 1 })
  tokenVersion!: number;
}
