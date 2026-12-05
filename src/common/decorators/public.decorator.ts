import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/**
 * 标记控制器或路由无需登录即可访问。
 * */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
