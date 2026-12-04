import type { ValueTransformer } from 'typeorm';

/**
 * decimal 列与 number 之间的转换。
 *
 * MySQL 的 decimal 默认以字符串返回（如 "12.50"），这里统一转成 number；
 * 写入时 undefined 必须原样保留，TypeORM 才会在 INSERT 里使用 DEFAULT，
 * 否则会被转成 NULL，导致带 NOT NULL DEFAULT 的列插入失败。
 */
export const decimalTransformer: ValueTransformer = {
  to: (value?: number | null): number | null | undefined =>
    value === undefined ? undefined : value === null ? null : Number(value),
  from: (value?: string | number | null): number =>
    value === undefined || value === null ? 0 : Number(value),
};
