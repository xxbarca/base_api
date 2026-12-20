# base_api

后端重写的空脚手架，使用 **pnpm** 管理依赖。当前只有可启动的 NestJS 工程和健康检查，P0/P1 业务实现按 `后端重写任务清单.md` 从零开始写。

## 环境

- Node >= 22
- pnpm
- MySQL 8（P0 数据库阶段再接入）

## 启动

```bash
cd /Users/liyang/Documents/ChatGPT/mall/base_api
pnpm install

# 开发环境：可选，按需覆盖默认值
cp .env.example .env.development
pnpm start:dev

# 生产环境：文件不要提交，变量由部署平台注入
cp .env.production.example .env.production
# 编辑 .env.production，填入真实 DB 密码和 JWT_SECRET
pnpm build
pnpm start:prod
```

环境文件按 `NODE_ENV` 选择，优先级从高到低：

1. 启动命令/部署平台注入的环境变量
2. `.env.<NODE_ENV>.local`
3. `.env.<NODE_ENV>`
4. `.env.local`
5. `.env`
6. 代码里的开发默认值

`NODE_ENV` 由 `start:dev` / `start:prod` 脚本注入，不要写在环境文件里，否则会出现“文件选择的是开发环境、校验却按生产环境跑”的错位。

启动时先做环境变量校验：`NODE_ENV=production` 缺 `JWT_SECRET`、密钥仍是示例值、`COOKIE_SECURE` 不为 true 或配置了不安全开关时，应用会直接拒绝启动。

默认地址：

- `GET http://localhost:3200/api/v1/`
- `GET http://localhost:3200/api/v1/health`
- Swagger `http://localhost:3200/docs`

## 目录

```text
base_api/
├── 后端重写任务清单.md      # 133 条需求的 P0–P7 任务分解
├── src/
│   ├── main.ts              # 启动入口：Cookie、全局前缀、Swagger
│   ├── app.module.ts        # 根模块 + ConfigModule 校验
│   ├── app.controller.ts    # 服务信息与健康检查
│   └── common/config/
│       └── env.validation.ts # 环境变量启动校验
├── .env.production.example     # 生产环境模板，复制为 .env.production 后填真实值
├── .env.example
├── nest-cli.json
├── package.json
├── pnpm-workspace.yaml
├── tsconfig.json
└── tsconfig.build.json
```

## 依赖说明

已预装后续阶段会用到的依赖，避免每条任务重复加包：

- NestJS 11、ConfigModule、Swagger
- TypeORM、mysql2
- class-validator、class-transformer
- JWT、cookie-parser

但数据库模块、全局响应/异常、认证等代码尚未创建，按清单逐条补。

## 当前状态

已有：工程配置、pnpm 锁文件、启动入口、根模块、健康检查、Swagger、`.env.example`、ConfigModule 环境变量启动校验（`src/common/config/env.validation.ts`）。

尚未创建：统一响应/异常、DTO 校验、分页、软删除、数据库连接与迁移、认证/权限/审计。这些按清单逐条补。

## 下一步

P0-01 已补齐环境变量强校验，下一步从清单 `P0-02` 继续；P0/P1 全部通过前不要写 P2 业务模块。
