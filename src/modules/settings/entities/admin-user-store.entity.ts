import { ApiProperty } from '@nestjs/swagger';
import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '@/common/entities/base.entity';
import { AdminUser } from '@/modules/settings/entities/admin-user.entity';
import { Store } from '@/modules/stores/entities/store.entity';

/**
 * 管理员与门店的授权绑定。
 *
 * 超级管理员不写映射，默认拥有全部门店；
 * 门店管理员和运营至少绑定一家门店，并指定一家主门店。
 */
@Entity('admin_user_stores')
@Index('uk_admin_store', ['adminId', 'storeId'], { unique: true })
@Index('idx_admin_store_admin', ['adminId'])
export class AdminUserStore extends BaseEntity {
  /** 管理员 ID，对应 admin_users.id。 */
  @ApiProperty({ description: '管理员 ID' })
  @Column({ name: 'admin_id', length: 36 })
  adminId!: string;

  /**
   * 管理员关联对象。
   *
   * 不设置 eager，普通查询不会自动带出管理员；
   * 需要时通过 relations 显式加载。
   */
  @ManyToOne(() => AdminUser, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'admin_id' })
  admin!: AdminUser;

  /** 门店 ID，对应 stores.id。 */
  @ApiProperty({ description: '门店 ID' })
  @Column({ name: 'store_id', length: 36 })
  storeId!: string;

  /**
   * 门店关联对象。
   *
   * 不设置 eager，普通查询不会自动带出门店。
   */
  @ManyToOne(() => Store, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'store_id' })
  store!: Store;

  /**
   * 是否为主门店。
   *
   * 一个管理员可以绑定多家门店，但只应有一家主门店；
   * 当前数据库没有强制唯一，需要在业务层保证。
   */
  @ApiProperty({ description: '是否为主门店' })
  @Column({ name: 'is_primary', type: 'boolean', default: false })
  isPrimary!: boolean;
}
