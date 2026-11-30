import type { ValueTransformer } from 'typeorm';

export const decimalTransformer: ValueTransformer = {
  to: (value?: number | null): number | null =>
    value === undefined || value === null ? null : Number(value),
  from: (value?: string | number | null): number =>
    value === undefined || value === null ? 0 : Number(value),
};
