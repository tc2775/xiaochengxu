# 88bi8 CRM Server

企业级 SaaS CRM 后端 API 服务（基础架构阶段）。

## 技术栈

- NestJS
- TypeScript
- Prisma
- MySQL
- JWT / Passport
- class-validator / class-transformer

## 启动

```bash
cd server
npm install
npm run start:dev
```

健康检查：

```text
GET http://localhost:3000/api/health
```

预期返回：

```json
{
  "status": "ok",
  "service": "88bi8-crm-server"
}
```

## 环境变量

复制 `.env.example` 为 `.env`，按需修改：

| 变量 | 说明 |
|------|------|
| `PORT` | 服务端口，默认 `3000` |
| `DATABASE_URL` | MySQL 连接串（示例） |
| `JWT_SECRET` | JWT 密钥（示例） |
| `CORS_ORIGIN` | 允许的前端源，默认 `http://localhost:5173` |

## 目录结构

```text
src/
├── modules/          # 业务模块骨架（auth/user/customer/order/sales/dashboard）
├── common/           # 公共能力（health、utils）
├── config/           # 环境配置
├── prisma/           # PrismaService
├── app.module.ts
└── main.ts
prisma/
└── schema.prisma     # MySQL schema（暂无业务模型）
```

## 当前状态

Task 9：用户登录认证已接通。

- `POST /api/auth/login` 已可用
- 默认管理员：`admin` / `123456`
- Prisma `$connect` 已启用，并完成 migrate + seed
- Admin 登录已改为调用真实 Auth API（JWT）
