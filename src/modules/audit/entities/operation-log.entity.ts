import { ApiProperty } from '@nestjs/swagger';
import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '@/common/entities/base.entity';

/**
 * 后台关键写操作审计。
 *
 * 登录日志只覆盖认证事件；本表记录新增、修改、删除、
 * 状态流转、调拨、备份等业务动作。
 *
 * 写入采用快照字段：admin_name、role、store_name 都是当时的值，
 * 后续管理员改名或门店改名不会影响历史审计记录。
 */
@Entity('operation_logs')
@Index('idx_operation_log_admin', ['adminId'])
@Index('idx_operation_log_store', ['storeId'])
@Index('idx_operation_log_created', ['createdAt'])
export class OperationLog extends BaseEntity {
  /** 操作管理员 ID。 */
  @ApiProperty()
  @Column({ name: 'admin_id', type: 'varchar', length: 36 })
  adminId!: string;

  /** 操作管理员姓名快照。 */
  @ApiProperty()
  @Column({ name: 'admin_name', length: 80, default: '' })
  adminName!: string;

  /** 操作管理员角色快照，例如“超级管理员”“门店管理员”。 */
  @ApiProperty()
  @Column({ length: 30, default: '' })
  role!: string;

  /** 操作名称，例如“修改商品”“新增门店”“删除优惠券”。 */
  @ApiProperty({ example: '修改商品' })
  @Column({ length: 120 })
  action!: string;

  /** 资源类型，例如“商品”“门店”“订单”“优惠券”。 */
  @ApiProperty({ example: '商品' })
  @Column({ length: 40, default: '' })
  resource!: string;

  /** HTTP 请求方法，例如 POST、PUT、PATCH、DELETE。 */
  @ApiProperty({ example: 'PUT' })
  @Column({ length: 10 })
  method!: string;

  /** 请求路径，例如 /products/p-1。 */
  @ApiProperty({ example: '/products/p-1' })
  @Column({ length: 255 })
  path!: string;

  /**
   * 操作涉及的门店 ID。
   *
   * 超级管理员的全店操作、非门店资源操作允许为 NULL。
   */
  @ApiProperty({ nullable: true })
  @Column({ name: 'store_id', type: 'varchar', length: 36, nullable: true })
  storeId?: string | null;

  /** 操作涉及的门店名称快照。 */
  @ApiProperty({ nullable: true })
  @Column({ name: 'store_name', length: 80, default: '' })
  storeName!: string;

  /** 客户端 IP 地址。 */
  @ApiProperty()
  @Column({ length: 60, default: '' })
  ip!: string;

  /** 客户端设备信息，通常来自 User-Agent。 */
  @ApiProperty()
  @Column({ length: 200, default: '' })
  device!: string;

  /** HTTP 响应状态码，例如 200、400、403、500。 */
  @ApiProperty({ example: 200 })
  @Column({ name: 'status_code', type: 'int', default: 200 })
  statusCode!: number;

  /** 操作是否成功。 */
  @ApiProperty()
  @Column({ type: 'boolean', default: true })
  success!: boolean;

  /**
   * 操作详情。
   *
   * 可存放经过脱敏的请求参数、错误信息或变更摘要；
   * 不允许写入密码、token、完整手机号等敏感数据。
   */
  @ApiProperty({ nullable: true })
  @Column({ type: 'text', nullable: true })
  detail?: string | null;
}
