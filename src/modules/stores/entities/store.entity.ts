import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '@/common/entities/base.entity';
import { ApiProperty } from '@nestjs/swagger';
import { decimalTransformer } from '@/common/transformers/decimal.transformer';

/**
 * 门店。
 *
 * 一家实际门店对应一条记录；name + branch 组合唯一。
 * 软删除后记录仍保留，因此同名同分店不能直接再次新增。
 */
@Entity('stores')
@Index('uk_store_branch', ['name', 'branch'], { unique: true })
export class Store extends BaseEntity {
  /** 门店名称，例如“滨江店”。 */
  @ApiProperty()
  @Column({ length: 80 })
  name!: string;

  /** 门店分店标识，例如“旗舰店”“二店”；与 name 组合唯一。 */
  @ApiProperty()
  @Column({ length: 80 })
  branch!: string;

  /** 门店标语，用于前台展示。 */
  @ApiProperty()
  @Column({ length: 120, default: '' })
  slogan!: string;

  /** 门店详细地址。 */
  @ApiProperty()
  @Column({ length: 255, default: '' })
  address!: string;

  /** 距离展示文案，例如“1.2km”；不是真实地理距离计算结果。 */
  @ApiProperty()
  @Column({ length: 30, default: '-' })
  distance!: string;

  /** 门店评分，范围 0.0 ~ 5.0。 */
  @ApiProperty()
  @Column({
    type: 'decimal',
    precision: 2,
    scale: 1,
    default: 5,
    transformer: decimalTransformer,
  })
  rating!: number;

  /** 月销量，用于前台展示。 */
  @ApiProperty()
  @Column({ name: 'monthly_sales', type: 'int', default: 0 })
  monthlySales!: number;

  /** 配送费，单位元。 */
  @ApiProperty()
  @Column({
    name: 'delivery_fee',
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0,
    transformer: decimalTransformer,
  })
  deliveryFee!: number;

  /** 预计配送时间，单位分钟。 */
  @ApiProperty()
  @Column({ name: 'delivery_minutes', type: 'int', default: 40 })
  deliveryMinutes!: number;

  /** 免配送费门槛，单位元；订单金额达到该值免配送费。 */
  @ApiProperty()
  @Column({
    name: 'free_delivery_threshold',
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 30,
    transformer: decimalTransformer,
  })
  freeDeliveryThreshold!: number;

  /** 预计自提时间，单位分钟。 */
  @ApiProperty()
  @Column({ name: 'pickup_minutes', type: 'int', default: 20 })
  pickupMinutes!: number;

  /** 打包费，单位元。 */
  @ApiProperty()
  @Column({
    name: 'pack_fee',
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0,
    transformer: decimalTransformer,
  })
  packFee!: number;

  /**
   * 会员折扣展示文案，例如“会员 9 折”。
   *
   * 这是历史展示字段，真正参与金额计算的是 memberDiscountRate。
   */
  @ApiProperty()
  @Column({ name: 'member_discount', length: 50, default: '' })
  memberDiscount!: string;

  /**
   * 会员折扣百分比。
   *
   * 10 表示减免 10%，即九折；0 表示不打折。
   * 这是结构化数值字段，用于订单金额计算，不用于展示文案。
   */
  @ApiProperty({ description: '会员折扣百分比，10 表示减免 10%' })
  @Column({
    name: 'member_discount_rate',
    type: 'decimal',
    precision: 5,
    scale: 2,
    default: 0,
    transformer: decimalTransformer,
  })
  memberDiscountRate!: number;

  /** 首页 Banner 上的角标文案，例如“新品”。 */
  @ApiProperty()
  @Column({ name: 'banner_tag', length: 80, default: '' })
  bannerTag!: string;

  /** 首页 Banner 主标题。 */
  @ApiProperty()
  @Column({ name: 'banner_title', length: 120, default: '' })
  bannerTitle!: string;

  /** 首页 Banner 描述文案。 */
  @ApiProperty()
  @Column({ name: 'banner_desc', length: 255, default: '' })
  bannerDesc!: string;

  /** 首页 Banner 按钮文案，例如“立即下单”。 */
  @ApiProperty()
  @Column({ name: 'banner_btn', length: 80, default: '' })
  bannerBtn!: string;

  /** 首页 Banner 是否启用。 */
  @ApiProperty()
  @Column({ name: 'banner_on', type: 'boolean', default: true })
  bannerOn!: boolean;

  /** 打卡模块标题。 */
  @ApiProperty()
  @Column({ name: 'punch_title', length: 120, default: '' })
  punchTitle!: string;

  /** 打卡模块副标题。 */
  @ApiProperty()
  @Column({ name: 'punch_sub', length: 255, default: '' })
  punchSub!: string;

  /** 打卡模块是否启用。 */
  @ApiProperty()
  @Column({ name: 'punch_on', type: 'boolean', default: true })
  punchOn!: boolean;

  /** 门店状态：on 营业，off 停用。 */
  @ApiProperty({ enum: ['on', 'off'] })
  @Column({ type: 'varchar', length: 12, default: 'on' })
  status!: 'on' | 'off';
}
