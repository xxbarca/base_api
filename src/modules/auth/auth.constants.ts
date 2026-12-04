export const ADMIN_SESSION_COOKIE = 'ny_admin_session';

/** 会话固定 8 小时，不提供长期免登录。 */
export const SESSION_MAX_AGE_MS = 8 * 60 * 60 * 1000;

export const MAX_LOGIN_FAILURES = 5;

export const LOCK_DURATION_MS = 15 * 60 * 1000;
