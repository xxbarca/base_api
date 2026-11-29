import { randomUUID } from 'node:crypto';
import {
  BeforeInsert,
  CreateDateColumn,
  DeleteDateColumn,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

/**
 * 所有业务表的公共基类。
 *
 * 统一使用 varchar 主键和创建、更新、软删除时间字段，
 * 既兼容后台设计中的字符串 ID，也方便统一做软删除。
 *
 * repository.softDelete(id)  → 写入 deleted_at
 * repository.find()          → 自动排除 deleted_at 非空的行
 * repository.find({ withDeleted: true }) → 包含已软删的行
 * repository.restore(id)     → 把 deleted_at 置空
 */
export abstract class BaseEntity {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id!: string;

  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 6 })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 6 })
  updatedAt!: Date;

  @DeleteDateColumn({
    name: 'deleted_at',
    type: 'datetime',
    precision: 6,
    nullable: true,
  })
  deletedAt?: Date | null;

  @BeforeInsert()
  protected ensureId(): void {
    this.id ||= randomUUID();
  }
}
