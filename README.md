# base_api

`backend` 的后端重写工程，使用 **NestJS 11 + TypeORM + MySQL + pnpm**。

当前处于 P0 基础设施阶段：已有工程配置、环境变量校验、启动入口、健康检查和 Swagger；业务模块按 `后端重写任务清单.md` 从 P0 开始逐条补齐。

## 环境要求

- Node.js >= 22
- pnpm
- MySQL 8（P0-10 接入）

## 启动

```bash
cd /Users/liyang/Documents/ChatGPT/mall/base_api
pnpm install

# 开发环境：以模板为起点，按需修改
cp .env.example .env.development
pnpm start:dev
```

生产环境：

```bash
# .env.production 不要提交；从模板复制后填真实值
cp .env.example .env.production
# 至少修改 JWT_SECRET、DB_PASSWORD、ADMIN_ORIGINS、COOKIE_SECURE、SWAGGER_ENABLED

pnpm build
pnpm start:prod
```

默认地址：

- 服务信息：`GET http://localhost:3200/api/v1/`
- 健康检查：`GET http://localhost:3200/api/v1/health`
- Swagger：`http://localhost:3200/docs`

## 环境文件

当前代码按 `NODE_ENV` 选择环境文件：

```text
NODE_ENV=development  → .env.development → .env
NODE_ENV=test         → .env.test        → .env
NODE_ENV=production   → .env.production  → .env
```

优先级从高到低：

1. 启动命令或部署平台注入的环境变量
2. `.env.<NODE_ENV>`
3. `.env`
4. 代码里的开发默认值

说明：

- 前面的文件优先，同名变量会覆盖后面的文件。
- 当前没有加载 `.env.local` 和 `.env.<NODE_ENV>.local`；需要本机覆盖时，直接改对应环境文件。
- `NODE_ENV` 由启动脚本注入，不要写进环境文件。
- `.env.production` 不要提交；`.env.development` 可以提交，但不要放真实数据库密码和生产 JWT 密钥。
- 项目当前没有 `.env.test`；`pnpm start:test` 会读取 `.env.test`，文件不存在时回落到 `.env` 和代码默认值。

## 启动脚本

| 命令 | NODE_ENV | 用途 |
| --- | --- | --- |
| `pnpm start:dev` | `development` | 开发监听启动 |
| `pnpm start:test` | `test` | 测试环境启动 |
| `pnpm build` | 不设置 | 只编译，不启动 |
| `pnpm start:prod` | `production` | 运行已编译的 `dist/main.js` |
| `pnpm typecheck` | 不设置 | TypeScript 类型检查 |

`pnpm start:prod` 不会编译代码；修改源码后必须先执行 `pnpm build`，否则运行的仍是旧 `dist`。

## 环境变量

| 变量 | 开发默认 | 生产要求 | 说明 |
| --- | --- | --- | --- |
| `NODE_ENV` | `development` | `production` | 由启动脚本注入 |
| `PORT` | `3200` | 1-65535 | 服务端口 |
| `API_PREFIX` | `api/v1` | 不能以 `/` 开头或结尾 | 全局路由前缀 |
| `SWAGGER_ENABLED` | `true` | 当前必须 `false` | 生产 Swagger 开关 |
| `ADMIN_ORIGINS` | 本地 3100 | HTTPS 来源，逗号分隔 | 后台跨源白名单 |
| `TZ` | `Asia/Shanghai` | 只能是 `Asia/Shanghai` | 统一时区 |
| `DB_HOST` | `127.0.0.1` | 必填 | 数据库主机 |
| `DB_PORT` | `3306` | 1-65535 | 数据库端口 |
| `DB_USERNAME` | `root` | 必填 | 数据库账号 |
| `DB_PASSWORD` | 空 | 至少 8 位 | 数据库密码 |
| `DB_DATABASE` | `base_api` | 必填 | 数据库名 |
| `DB_TIMEZONE` | `+08:00` | `+08:00` | MySQL 时区 |
| `DB_LOGGING` | `false` | 必须 `false` | SQL 日志 |
| `DB_MIGRATIONS_RUN` | `false` | 按部署策略 | 启动时跑迁移 |
| `DB_SEED` | `false` | 必须 `false` | 启动时灌种子 |
| `JWT_SECRET` | 开发示例值 | 32 位以上随机串 | JWT 签名密钥 |
| `COOKIE_SECURE` | `false` | 必须 `true` | 登录 Cookie 安全标记 |

生成生产 JWT 密钥：

```bash
openssl rand -hex 32
```

生产环境启动失败时，优先检查：

- `JWT_SECRET` 缺失、长度不足或仍是示例值
- `DB_PASSWORD` 少于 8 位
- `ADMIN_ORIGINS` 不是 HTTPS
- `COOKIE_SECURE` 不是 `true`
- 生产环境开启了 `DB_SEED`、`DB_LOGGING` 或 Swagger

## PM2 启动

```bash
# 只装一次
npm install -g pm2

cd /Users/liyang/Documents/ChatGPT/mall/base_api
mkdir -p logs
pnpm install --frozen-lockfile
pnpm build

pm2 start ecosystem.config.cjs
pm2 status
pm2 logs base-api
```

`ecosystem.config.cjs` 会注入 `NODE_ENV=production`，并以 `base_api/` 为工作目录。`.env.production` 由应用启动时读取，PM2 本身不解析 env 文件。

常用命令：

```bash
pm2 restart base-api --update-env
pm2 stop base-api
pm2 delete base-api
pm2 save
pm2 startup
```

发布更新：

```bash
pnpm install --frozen-lockfile
pnpm build
pm2 restart base-api --update-env
```

当前 PM2 是单实例 `fork` 模式。接入定时任务和本地上传后不要直接开多实例，否则会重复执行任务或出现文件不一致。

## 目录结构

```text
base_api/
├── src/
│   ├── main.ts                    # 启动入口：Cookie、全局前缀、Swagger
│   ├── app.module.ts              # 根模块 + ConfigModule
│   ├── app.controller.ts          # 服务信息与健康检查
│   └── common/config/
│       └── env.validation.ts      # 环境变量启动校验
├── ecosystem.config.cjs           # PM2 生产进程配置
├── 后端重写任务清单.md            # P0–P7 任务分解
├── .env.example                   # 环境变量模板
├── .env.development               # 开发环境配置
├── .env.production                # 生产环境配置，不提交
├── .env                           # 兜底配置，可选
├── nest-cli.json
├── package.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
├── tsconfig.json
├── tsconfig.build.json
└── README.md
```

## 依赖说明

已预装后续阶段会用到的依赖，避免每条任务重复加包：

- NestJS 11、ConfigModule、Swagger
- TypeORM、mysql2
- class-validator、class-transformer
- JWT、cookie-parser

数据库模块、全局响应/异常、认证等代码尚未创建，按清单逐条补。

## 当前状态

已具备：

- NestJS 工程与 pnpm 锁文件
- `.env.development` / `.env.test` / `.env.production` 环境文件选择
- 环境变量启动校验
- 生产环境弱密钥、缺数据库凭据、不安全 Cookie 的启动拦截
- 健康检查
- Swagger
- PM2 配置

尚未实现：

- 统一成功响应
- 统一异常响应
- DTO 校验
- 分页与排序
- 软删除与通用仓储
- 数据库连接与迁移
- 登录、权限、审计
- P2 以后业务模块

## 已知限制

- 当前没有 `.env.test` 文件；使用 `start:test` 前需要补 `.env.test`，否则会使用 `.env` 和代码默认值。
- 当前没有加载 `.env.local` 和 `.env.<NODE_ENV>.local`。
- 生产环境当前不允许 `SWAGGER_ENABLED=true`；这与 GEN-01 的“生产可显式开启”还有差异，待 P0-02 对齐。
- `.env.example` 是开发模板；复制为 `.env.production` 后必须替换生产密钥和数据库密码。
- 健康检查还是裸 JSON，统一响应结构在 P0-03 实现。

## 验证

```bash
pnpm install --frozen-lockfile
pnpm typecheck
pnpm build

pnpm start:dev
curl -i http://127.0.0.1:3200/api/v1/health
```

## 下一步

按 `后端重写任务清单.md` 继续 P0-02 全局装配。
