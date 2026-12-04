# base_api

`backend` 的后端重写工程，用于按模块重学并复现 `backend` 的实现。
技术栈：**NestJS 11 + TypeORM 0.3 + MySQL 8 + pnpm**，接口统一前缀 `/api/v1`。

当前进度：**P0 基础设施已完成（P0-01 ~ P0-14），P1 认证与权限待开始**。
逐条任务、验收标准和验证记录见 `后端重写任务清单.md`。

## 环境要求

- Node.js 22（实测 v22.23.2）
- pnpm（实测 v12.21.0）
- MySQL 8，本工程使用独立库 `base_api`，不复用 `backend` 的 `wx_mall`

## 快速开始

```bash
pnpm install

# 开发环境：以模板为起点
cp .env.example .env.development
# 填 DB_PASSWORD、DB_DATABASE

# 建库（只需一次）
mysql -uroot -p -e "CREATE DATABASE IF NOT EXISTS base_api DEFAULT CHARSET utf8mb4 COLLATE utf8mb4_unicode_ci;"

pnpm migration:run
pnpm seed:admin
pnpm start:dev
```

启动后可访问：

- 服务信息：`GET http://localhost:3200/api/v1/`
- 健康检查：`GET http://localhost:3200/api/v1/health`
- Swagger：`http://localhost:3200/docs`

统一响应结构：

```json
{ "code": 0, "message": "success", "data": {}, "timestamp": "2026-12-04T14:00:00.000Z" }
```

## 环境文件

按 `NODE_ENV` 分层加载，后者只做兜底：

```text
NODE_ENV=development  → .env.development → .env
NODE_ENV=test         → .env.test        → .env
NODE_ENV=production   → .env.production  → .env
```

优先级从高到低：

1. 启动命令或部署平台注入的环境变量
2. `.env.<NODE_ENV>`
3. `.env`
4. `env.validation.ts` 里的默认值

注意：

- 前面的文件优先，同名变量覆盖后面的文件。
- 不加载 `.env.local`、`.env.<NODE_ENV>.local`；本机覆盖直接改对应环境文件。
- `NODE_ENV` 由 `pnpm` 脚本注入，不要写进环境文件。
- `.env.development`、`.env.example` 提交；`.env.production`、`.env` 已在 `.gitignore` 中，不要提交。
- 生产环境配置不合法时应用直接退出，不会带半套配置启动。

## 环境变量

| 变量                | 开发默认                                | 生产要求                    | 说明                 |
| ------------------- | --------------------------------------- | --------------------------- | -------------------- |
| `NODE_ENV`          | `development`                           | `production`                | 由启动脚本注入       |
| `PORT`              | `3200`                                  | 1-65535                     | 服务端口             |
| `API_PREFIX`        | `api/v1`                                | 不能以 `/` 开头或结尾       | 全局路由前缀         |
| `SWAGGER_ENABLED`   | `true`                                  | 默认 `false`，可显式开启    | 生产 Swagger 开关    |
| `ADMIN_ORIGINS`     | `http://localhost:3100,http://127.0.0.1:3100` | 必须是 HTTPS，逗号分隔 | 后台跨源白名单       |
| `TZ`                | `Asia/Shanghai`                         | 只能是 `Asia/Shanghai`      | 统一时区             |
| `DB_HOST`           | `127.0.0.1`                             | 必填                        | 数据库主机           |
| `DB_PORT`           | `3306`                                  | 1-65535                     | 数据库端口           |
| `DB_USERNAME`       | `root`                                  | 必填                        | 数据库账号           |
| `DB_PASSWORD`       | 空                                      | 至少 8 位                   | 数据库密码           |
| `DB_DATABASE`       | `base_api`                              | 必填                        | 数据库名             |
| `DB_TIMEZONE`       | `+08:00`                                | `+08:00`                    | MySQL 时区           |
| `DB_LOGGING`        | `false`                                 | 必须 `false`                | SQL 日志             |
| `DB_MIGRATIONS_RUN` | `false`                                 | 按部署策略                  | 启动时跑迁移         |
| `DB_SEED`           | `false`                                 | 必须 `false`                | 启动时灌种子         |
| `JWT_SECRET`        | `base-api-dev-secret-change-me`         | 32 位以上随机串             | JWT 签名密钥         |
| `COOKIE_SECURE`     | `false`                                 | 必须 `true`                 | 登录 Cookie 安全标记 |

生成生产 JWT 密钥：

```bash
openssl rand -hex 32
```

生产启动失败时，优先检查：

- `JWT_SECRET` 缺失、长度不足或仍是示例值
- `DB_PASSWORD` 少于 8 位
- `ADMIN_ORIGINS` 不是 HTTPS
- `COOKIE_SECURE` 不是 `true`
- 生产环境开启了 `DB_SEED` 或 `DB_LOGGING`

## 启动脚本

| 命令              | NODE_ENV    | 作用                            |
| ----------------- | ----------- | ------------------------------- |
| `pnpm start:dev`  | development | 监听启动，改代码自动重启        |
| `pnpm start`      | development | 运行已编译的 `dist/main.js`     |
| `pnpm start:test` | test        | 测试环境启动                    |
| `pnpm build`      | 不设置      | 只编译到 `dist/`，不启动        |
| `pnpm start:prod` | production  | 运行已编译的 `dist/main.js`     |
| `pnpm typecheck`  | 不设置      | `tsc --noEmit`                  |
| `pnpm format`     | 不设置      | prettier 写入                   |
| `pnpm format:check` | 不设置    | prettier 只检查                 |

`pnpm build` 与 `NODE_ENV` 无关，它只做 TypeScript 编译。
`pnpm start:prod` 不编译，改完源码必须先 `pnpm build`，否则跑的仍是旧 `dist`。

## 数据库与迁移

- `synchronize: false`，表结构只由迁移维护。
- 迁移记录表为 `typeorm_migrations`。
- `data-source.ts` 供 CLI 使用，`typeorm-options.ts` 供应用启动使用，两者共用同一套连接参数。
- 实体由 glob 扫描加载：`dist/**/*.entity.js`，新增实体不用改注册表。

已有迁移：

```text
1796022492466-InitAuthSchema.ts              建 stores / admin_users / admin_user_stores / login_logs / operation_logs
1796023382160-AddOperationLogCreatedIndex.ts 补 idx_operation_log_created
```

常用命令：

```bash
# 生成迁移：名字由参数传入，目录固定 src/database/migrations
pnpm migration:generate AddSomething

# 执行 / 回退 / 查看
pnpm migration:run
pnpm migration:revert
pnpm migration:show
```

注意事项：

- `pnpm migration:generate` 后面**不要加 `--`**。pnpm 会把 `--` 原样传给 TypeORM，报 `Not enough non-option arguments: got 0`。
- 迁移文件的时间戳由 TypeORM 生成，执行后不要改名，否则 `migration:show` 会认为它没执行过。
- `migration:revert` 每次只回退一条，且会真的删表删列；库里有数据后不要随手回退。
- 改实体后先 `migration:generate`，再 `migration:run`，不要打开 `synchronize`。

## 种子数据

```bash
pnpm seed:admin
```

幂等：已存在则跳过，不会重复插入。演示数据：

| 账号        | 密码     | 角色       | 门店                            |
| ----------- | -------- | ---------- | ------------------------------- |
| 13800000001 | admin123 | 超级管理员 | 不绑定门店                      |
| 13800000002 | admin123 | 门店管理员 | 暖阳烘焙 / 幸福里店（主门店）   |

密码用 `scrypt` 哈希后存 `salt:hash`，库里不存明文。

## 目录结构

```text
base_api/
├── src/
│   ├── main.ts                        # 启动入口：Cookie、安全头、CORS、同源校验、全局装配、Swagger
│   ├── app.module.ts                  # 根模块、ConfigModule、TypeOrmModule
│   ├── app.controller.ts              # GET / 与 GET /health
│   ├── common/
│   │   ├── access-control/            # 门店范围上下文、@CurrentStoreScope
│   │   ├── config/env.validation.ts   # 环境变量启动校验
│   │   ├── controllers/base-crud.controller.ts
│   │   ├── dto/pagination-query.dto.ts
│   │   ├── entities/base.entity.ts    # UUID 主键 + created/updated/deleted
│   │   ├── enums/status.enum.ts
│   │   ├── filters/http-exception.filter.ts
│   │   ├── interceptors/response.interceptor.ts
│   │   ├── interfaces/paginate-result.interface.ts
│   │   ├── pipes/validation.pipe.ts   # AppValidationPipe / DtoValidationPipe
│   │   ├── repositories/base.repository.ts
│   │   ├── services/base-crud.service.ts
│   │   ├── transformers/decimal.transformer.ts
│   │   └── utils/                     # password.util.ts、mask.util.ts
│   ├── database/
│   │   ├── data-source.ts             # TypeORM CLI 数据源
│   │   ├── typeorm-options.ts         # 应用运行时连接参数
│   │   ├── database.module.ts
│   │   ├── entities.ts                # 历史空注册表，已由 glob 取代，当前未使用
│   │   ├── migrations/
│   │   └── seeds/seed-admin.ts
│   └── modules/
│       ├── auth/auth.constants.ts     # Cookie 名、会话时长、锁定参数
│       ├── stores/entities/store.entity.ts
│       ├── settings/entities/         # admin-user / admin-user-store / login-log
│       └── audit/entities/operation-log.entity.ts
├── scripts/generate-migration.sh      # 迁移生成封装
├── ecosystem.config.cjs               # PM2 生产配置
├── .env.example
├── .env.development
├── .gitignore
├── .prettierrc / .prettierignore / .editorconfig
├── nest-cli.json
├── package.json / pnpm-lock.yaml / pnpm-workspace.yaml
├── tsconfig.json / tsconfig.build.json
└── 后端重写任务清单.md
```

## 已实现的基础设施

- 统一成功响应 `{code,message,data,timestamp}`、统一异常 `{code,message,details?,path,timestamp}`
- DTO 校验：`transform` + `whitelist` + `forbidNonWhitelisted`，多传字段直接 400
- 分页契约 `PaginationQueryDto`、`PaginateResult`、`paginationMeta`
- `BaseEntity`（UUID 主键、软删除）、`BaseRepository`（门店自动过滤、`paginate`、`count`）
- `BaseCrudService` / `BaseCrudController` 泛型 CRUD 基类
- TypeORM 连接、迁移、种子
- 安全基线：安全响应头、API 前缀严格 CSP、HSTS、CORS 白名单、变更请求 Origin/Referer 校验、HttpOnly Cookie 常量

## 安全基线

响应头：

```text
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
Referrer-Policy: no-referrer
Permissions-Policy: camera=(), microphone=(), geolocation=()
Content-Security-Policy: default-src 'none'; base-uri 'none'; frame-ancestors 'none'   # 仅 /api/*
Strict-Transport-Security: max-age=31536000; includeSubDomains                          # HTTPS 或生产
```

同源校验：`POST/PUT/PATCH/DELETE` 校验 `Origin`（缺失时用 `Referer`），同 host 或 `ADMIN_ORIGINS` 白名单放行，其余 403。
不带 `Origin`/`Referer` 的请求放行，用于兼容 curl 和服务端调用。

会话 Cookie（P1 登录时下发）：`ny_admin_session`、`httpOnly`、`sameSite=lax`、`path=/`、8 小时，生产或 `COOKIE_SECURE=true` 时加 `secure`。

## PM2

```bash
npm install -g pm2

mkdir -p logs
pnpm install --frozen-lockfile
pnpm build
pm2 start ecosystem.config.cjs

pm2 status
pm2 logs base-api
pm2 restart base-api --update-env
pm2 stop base-api
pm2 delete base-api
```

`ecosystem.config.cjs` 注入 `NODE_ENV=production`，工作目录为本项目根目录；`.env.production` 由应用自己加载，PM2 不解析 env 文件。
当前为单实例 `fork` 模式。后续接入定时任务和本地上传后不要直接开多实例。

## 验证

```bash
pnpm install --frozen-lockfile
pnpm format:check
pnpm typecheck
pnpm build

pnpm migration:show          # 两条迁移应为 [X]
pnpm seed:admin              # 已存在则跳过

pnpm start:dev
curl -i http://127.0.0.1:3200/api/v1/health
curl -i -X POST http://127.0.0.1:3200/api/v1/health -H 'Origin: http://evil.example.com'   # 期望 403
```

## 与 backend 的对应关系

| base_api                                                | backend  |
| ------------------------------------------------------- | -------- |
| `src/common/interceptors/response.interceptor.ts`        | 同名文件 |
| `src/common/filters/http-exception.filter.ts`            | 同名文件 |
| `src/common/pipes/validation.pipe.ts`                    | 同名文件 |
| `src/common/entities/base.entity.ts`                     | 同名文件 |
| `src/common/repositories/base.repository.ts`             | 同名文件 |
| `src/common/services/base-crud.service.ts`               | 同名文件 |
| `src/database/typeorm-options.ts`                        | 同名文件 |
| `src/modules/auth/auth.constants.ts`                     | 同名文件 |

学习方式：先读 `backend` 的实现，再在 `base_api` 里自己写一遍，最后用 `后端重写任务清单.md` 的验收标准对照。

## 已知限制

- 没有 `.env.test`，`pnpm start:test` 会回落到 `.env` 与代码默认值。
- 不加载 `.env.local`。
- 生产 `SWAGGER_ENABLED=true` 会对外暴露接口文档，只建议临时联调。
- 没有 ESLint，只有 prettier；`pnpm test` 与 e2e 尚未建立（P0-16）。
- `src/database/entities.ts` 是历史空注册表，实体已改为 glob 扫描加载，该文件目前未被使用。
- P1 及以后的业务模块尚未开始。