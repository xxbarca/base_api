const DEVELOPMENT_ORIGINS = [
  'http://localhost:3100',
  'http://127.0.0.1:3100',
];

const INVALID_PRODUCTION_SECRETS = new Set([
  'dev-only-change-me',
  'base-api-dev-secret-change-me',
  'replace-with-a-long-random-secret',
]);

type Environment = Record<string, unknown>;

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function required(
  env: Environment,
  key: string,
  errors: string[],
  minimumLength = 1,
): string {
  const value = text(env[key]);
  if (value.length < minimumLength) {
    errors.push(`生产环境 ${key} 必填，且长度至少为 ${minimumLength} 位`);
  }
  return value;
}

function booleanValue(
  env: Environment,
  key: string,
  fallback: boolean,
  errors: string[],
): string {
  const value = text(env[key]) || (fallback ? 'true' : 'false');
  if (value !== 'true' && value !== 'false') {
    errors.push(`${key} 只能是 true 或 false`);
    return value;
  }
  env[key] = value;
  return value;
}

function validatePort(env: Environment, key: string, errors: string[]): void {
  const port = Number(env[key]);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    errors.push(`${key} 必须是 1-65535 的整数端口`);
  }
}

function validatePrefix(env: Environment, errors: string[]): void {
  const prefix = text(env.API_PREFIX) || 'api/v1';
  if (!/^[A-Za-z0-9-]+(\/[A-Za-z0-9-]+)*$/.test(prefix)) {
    errors.push('API_PREFIX 只能由字母、数字、连字符和斜杠组成，且不能以斜杠开头或结尾');
  }
  env.API_PREFIX = prefix;
}

function validateOrigins(
  env: Environment,
  production: boolean,
  errors: string[],
): void {
  const configured = text(env.ADMIN_ORIGINS)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  if (production && configured.length === 0) {
    errors.push('生产环境 ADMIN_ORIGINS 必须明确列出后台来源');
    return;
  }
  const origins = configured.length ? configured : DEVELOPMENT_ORIGINS;
  const normalized: string[] = [];
  for (const value of origins) {
    try {
      const url = new URL(value);
      const validShape =
        url.origin === value &&
        (url.protocol === 'https:' ||
          (!production && url.protocol === 'http:'));
      if (!validShape) {
        errors.push(`ADMIN_ORIGINS 来源无效：${value}`);
        continue;
      }
      if (!normalized.includes(url.origin)) normalized.push(url.origin);
    } catch {
      errors.push(`ADMIN_ORIGINS 来源无效：${value}`);
    }
  }
  env.ADMIN_ORIGINS = normalized.join(',');
}

/**
 * ConfigModule 启动校验。
 *
 * 开发/测试保留本地默认值；生产环境拒绝弱密钥、缺失数据库凭据和不安全开关。
 * 非法配置直接抛错，应用不会带着半套配置启动。
 */
export function validateEnvironment(config: Environment): Environment {
  const env = { ...config };
  const errors: string[] = [];
  const nodeEnv = text(env.NODE_ENV) || 'development';
  if (!['development', 'production'].includes(nodeEnv)) {
    errors.push('NODE_ENV 只能是 development 或 production');
  }
  env.NODE_ENV = nodeEnv;
  const production = nodeEnv === 'production';

  env.PORT = text(env.PORT) || '3200';
  validatePort(env, 'PORT', errors);
  validatePrefix(env, errors);

  if (production) {
    required(env, 'DB_HOST', errors);
    required(env, 'DB_USERNAME', errors);
    required(env, 'DB_PASSWORD', errors, 8);
    required(env, 'DB_DATABASE', errors);
    const secret = required(env, 'JWT_SECRET', errors, 32);
    if (
      INVALID_PRODUCTION_SECRETS.has(secret) ||
      /change[-_ ]?me|dev[-_ ]?secret|replace[-_ ]/i.test(secret)
    ) {
      errors.push('生产环境 JWT_SECRET 不能沿用开发或示例密钥');
    }
  } else {
    env.DB_HOST = text(env.DB_HOST) || '127.0.0.1';
    env.DB_USERNAME = text(env.DB_USERNAME) || 'root';
    env.DB_PASSWORD = text(env.DB_PASSWORD);
    env.DB_DATABASE = text(env.DB_DATABASE) || 'base_api';
    env.JWT_SECRET = text(env.JWT_SECRET) || 'base-api-dev-secret-change-me';
  }

  env.DB_PORT = text(env.DB_PORT) || '3306';
  validatePort(env, 'DB_PORT', errors);
  env.TZ = text(env.TZ) || 'Asia/Shanghai';
  if (env.TZ !== 'Asia/Shanghai') {
    errors.push('TZ 必须为 Asia/Shanghai，订单日期和券有效期按北京时间计算');
  }
  env.DB_TIMEZONE = text(env.DB_TIMEZONE) || '+08:00';

  booleanValue(env, 'DB_MIGRATIONS_RUN', false, errors);
  booleanValue(env, 'DB_LOGGING', false, errors);
  booleanValue(env, 'DB_SEED', false, errors);
  booleanValue(env, 'COOKIE_SECURE', production, errors);
  booleanValue(env, 'SWAGGER_ENABLED', !production, errors);

  if (production && env.DB_LOGGING === 'true') {
    errors.push('生产环境不能开启 DB_LOGGING');
  }
  if (production && env.DB_SEED === 'true') {
    errors.push('生产环境不能开启 DB_SEED');
  }
  if (production && env.COOKIE_SECURE !== 'true') {
    errors.push('生产环境 COOKIE_SECURE 必须为 true');
  }
  if (production && env.SWAGGER_ENABLED === 'true') {
    errors.push('生产环境 SWAGGER_ENABLED 必须为 false');
  }
  validateOrigins(env, production, errors);

  if (errors.length) {
    throw new Error(`环境变量配置无效：\n- ${errors.join('\n- ')}`);
  }
  return env;
}
