# 00 — 现状审计报告（Current State Audit）

> 基于仓库真实代码的只读审计。审计日期依据仓库当前提交 `a1a344a`（基线标签 `crm-demo-baseline`）。  
> **结论先行：当前系统是「多租户销售型 CRM SaaS」，不是消费者商城 SaaS。**  
> 产品决策已在 Task 0.1 固化，详见 `01-product-blueprint.md` §0；实施分支 `commerce-saas-v1`。

---

## 0. 与已确认决策的对照（摘要）

| 决策 | 审计含义 |
|------|----------|
| CRM 保留至验收后隐藏菜单 | §7「应废弃或降级」改为**迁移期保留、验收后隐藏**，非立即删代码 |
| Miniapp 全面重建为消费者端 | 现 Tab「工作台/客户/订单/我的」均为员工端，P1 将整体替换 |
| 支付须微信 API v3 | 现 Billing MOCK、无交易 Payment 域 → P1 硬门槛 |
| Tenant 表名保留 + 独立 Store | 现无 Store；Tenant 可复用 |
| CRM Order ≠ TradeOrder | 现 Order 不可直接改造为交易单 |
| 独立 `platform-admin/` | 现无平台运营端与 PlatformUser |

## 1. 当前系统实际产品定位

| 维度 | 现状 | 代码/文档依据 |
|------|------|----------------|
| 产品自称 | SaaS CRM / 企业级客户管理 | `server/prisma/schema.prisma` L1；`admin/src/views/login/Login.vue`；`miniapp/src/pages.json` globalTitle「88bi8 CRM」 |
| 核心对象 | 销售员工、CRM 客户、跟进记录、手工销售订单 | `Customer` / `FollowRecord` / `SalesProfile` / `Order`（schema） |
| 小程序角色 | **商家员工工作台**（商家助手），非 C 端商城 | `miniapp/README.md`；`pages.json` Tab：工作台/客户/订单/我的 |
| 管理端角色 | 租户内员工后台（ADMIN/MANAGER/SALES/SERVICE） | `admin/src/router/index.ts`；`admin/src/utils/permission.ts` |
| SaaS 底座 | Tenant + Plan + Subscription + BillingOrder 已有雏形 | schema `Tenant`/`Plan`/`Subscription`/`BillingOrder` |
| 电商能力 | 基本缺失（无购物车、支付履约、SKU、会员营销） | schema 无 Cart/Payment/Shipment/SKU；miniapp 无商品货架页 |

文档漂移：`README.md` / `docs/architecture.md` 仍写「骨架」「终端用户侧」，与已实现的 CRM 功能不符，**不能作为现状依据**。

---

## 2. 现有模块盘点

### 2.1 Server（`server/src`）

| 模块 | 路径 | 状态 | 说明 |
|------|------|------|------|
| auth | `modules/auth/` | 已完成（含 Demo 捷径） | 密码登录、微信登录、JWT、profile |
| tenant | `modules/tenant/` | 半成品 | 读当前租户信息 |
| system | `modules/system/` | 已完成（租户侧） | 企业信息、员工 CRUD、操作日志、角色只读展示 |
| billing | `modules/billing/` | 半成品 | 套餐/订阅/配额可用；支付为 MOCK |
| customer | `modules/customer/` | 已完成（CRM） | 客户 CRUD、跟进、配额校验 |
| order | `modules/order/` | 半成品（CRM 销售单） | CRUD；金额信任客户端；无库存扣减 |
| sales | `modules/sales/` | 已完成（CRM） | 销售人员与统计 |
| dashboard | `modules/dashboard/` | 已完成 | 真实 Prisma 聚合 |
| user | `modules/user/user.module.ts` | 空壳 | `@Module({})` 无业务 |
| health | `common/health/` | 已完成 | `/live` `/ready` |
| 公共能力 | guards / filters / tenant-scope / data-scope | 半成品 | JWT+RBAC 可用；租户靠手写 |

入口装配：`server/src/app.module.ts`。

### 2.2 Admin（`admin/src`）

| 菜单/路由 | 路径 | 数据 | 依据 |
|-----------|------|------|------|
| 登录 | `/login` | 真实 API | `views/login/Login.vue` → `api/auth.ts` |
| 首页 | `/dashboard` | 真实 | `views/dashboard/index.vue` |
| 客户管理 | `/customer*` | 真实 | `views/customer/*` |
| 订单管理 | `/order*` | 真实 | `views/order/*` |
| 销售管理 | `/sales*` | 真实 | `views/sales/*` |
| 数据分析 | `/report` | **Mock** | `views/report/ReportIndex.vue` + `components/report/mock.ts` |
| 系统设置 | `/system/*` | 真实 | tenant/users/roles/logs |
| 套餐与计费 | `/system/billing` | 真实 API + MOCK 支付 | `views/billing/BillingCenter.vue` |

路由与角色：`admin/src/router/index.ts`；菜单权限：`admin/src/utils/permission.ts`。

### 2.3 Miniapp（`miniapp/src`）

| 页面 | pages.json | 性质 |
|------|------------|------|
| 工作台 | `pages/index/index` | 员工经营概览 + CRM 入口 |
| 登录 | `pages/login/login` | 账号/微信登录 |
| 我的客户 | `pages/customer/list` + `detail` | CRM |
| 我的订单 | `pages/order/list` | 销售订单列表（非消费者订单） |
| 个人中心 | `pages/profile/profile` | 员工资料 + 套餐用量 |

API：`api/auth.ts`、`customer.ts`、`order.ts`、`billing.ts` —— 均为真实后端；未发现 mock 模块。

### 2.4 Database（Prisma）

已有模型：`Tenant`、`User`、`OperationLog`、`Customer`、`FollowRecord`、`SalesProfile`、`Product`、`Order`、`OrderItem`、`Plan`、`Subscription`、`BillingOrder`。  
详见 `server/prisma/schema.prisma`。

缺失（电商必需）：`Store`、`Staff`（独立于 User）、`ConsumerIdentity`、`StoreMember`、`Category`、`ProductSPU/SKU`、`Inventory`、`Cart`、`Address`、`Payment`、`Shipment`、`Refund/AfterSale`、`UsageRecord` 等。

---

## 3. 当前真实业务闭环

```text
租户管理员开通（Seed/手工）
  → Admin 登录（密码）
  → 维护员工 / 客户 / 手工录销售订单
  → （可选）购买套餐 BillingOrder → MOCK 支付
小程序员工登录（密码或微信 Demo）
  → 看工作台指标 → 跟客户 → 看自己的订单
```

**不是**商城闭环：无「选品 → 加购 → 结算 → 微信支付 → 发货 → 售后」。

---

## 4. 已完成 / 半成品 / Mock / 缺失

### 已完成（相对 CRM Demo）

- 多租户字段与登录态携带 `tenantId`（JWT）
- CRM 客户、跟进、销售、销售订单 CRUD（服务端 + Admin + 部分 Miniapp）
- Dashboard 真实统计
- 套餐定义、订阅绑定、客户/用户配额校验（`billing/quota.service.ts`）
- 操作日志、健康检查、生产安全基线（Helmet/限流等，历史 Task 19-A）
- CI：`verify` + migrate-check + dependency-audit gate

### 半成品

- `Product`：仅订单模块只读列表，无独立商品管理模块
- 微信登录：无正式 AppID/Secret 时走 Demo openid/绑定
- Billing 支付：渠道写死 MOCK
- 角色权限：前端菜单过滤 + 后端 `@Roles`；无细粒度 Permission 表；`RoleManage.vue` 偏展示
- 租户隔离：依赖各 Service 手写 `tenantId`，`withTenantScope` 未被调用

### Mock

- Admin 数据分析整页：`admin/src/components/report/mock.ts`
- Billing 支付：`billing.service.ts` `payChannel: 'MOCK'`（约 L493）

### 缺失（相对电商 SaaS P1）

- 平台运营端（跨租户治理）
- 店铺 Store、多店模型
- 消费者身份与会员
- 商品 SPU/SKU、类目、库存事务
- 购物车、地址、结算、微信支付
- 履约发货、售后/退款
- 营销（优惠券/满减等）
- 商城装修、分销、开放平台

---

## 5. 多租户 / 鉴权 / 权限 / 套餐计费实现程度

| 能力 | 程度 | 依据 |
|------|------|------|
| 租户实体 | 有 | `Tenant` model |
| 请求租户上下文 | JWT `tenantId` | `auth.service.ts` `buildLoginResult`；`jwt.strategy.ts` |
| 查询隔离 | **约定式手写** | 各 `*.service.ts` 调 `getCurrentTenantId`；`withTenantScope` 仅定义于 `common/utils/tenant-scope.ts` |
| 数据范围（销售只看自己） | 有 | `common/utils/data-scope.ts` |
| RBAC | 粗粒度角色枚举 | `UserRole`；`RolesGuard` |
| 账号禁用即时生效 | **否** | `jwt.strategy.validate` 只回放 payload，不查库 |
| 套餐/订阅 | 有 | `Plan`/`Subscription` |
| 配额 | 有（客户数/用户数） | `quota.service.ts` + customer/system 创建前校验 |
| 真实收款 | **无** | MOCK pay |

---

## 6. 专项风险检查（必须项）

### 6.1 订单金额与商品价格是否服务端可信计算？

**否。信任客户端。**

- DTO 要求提交 `amount` 与行 `price`：`server/src/modules/order/dto/create-order.dto.ts`
- 创建时直接写入 `dto.amount` / `item.price`：`order.service.ts` L160–167
- 仅校验 `productId` 属于租户（L144–150），**不读取 `Product.price`，不重算合计**
- 更新可改 `dto.amount`：`order.service.ts` L194

**风险：** 任意改价、金额篡改。

### 6.2 库存是否真实扣减？

**否。**

- `Product.stock` 存在于 schema，但订单创建路径无 `stock` update/decrement
- `listProducts` 仅展示（`order.service.ts`）

**风险：** 超卖、库存字段无业务意义。

### 6.3 订单号跨租户或并发冲突？

**存在风险。**

- 生成：`YYYYMMDD` + 租户内 `count+1`：`order.service.ts` `generateOrderNo` L343–352
- Schema：`orderNo String @unique` **全局唯一**（`schema.prisma` Order）
- 跨租户同日可生成相同号（双方都是 `202607290001`）→ 唯一约束冲突
- 同租户并发 count-then-insert 无事务/锁 → 竞态

### 6.4 微信登录是否含 Demo 账号绑定？

**是。**

- 无 openid 用户时绑定 `WECHAT_DEMO_USERNAME || 'sales'`：`auth.service.ts` L73–86
- 无微信凭证时 Demo openid：同文件 `resolveOpenId`（约 L180–202）

**风险：** 身份串号、越权登录固定销售账号。

### 6.5 租户隔离是否依赖开发者手动加 `tenantId`？

**是。**

- 无 Prisma middleware/extension 强制注入
- `withTenantScope` 未被业务调用（全仓仅定义处）

**风险：** 新接口漏写即串租。

### 6.6 JWT 角色/账号状态变化能否立即生效？

**否。**

- `jwt.strategy.ts` `validate` 直接返回 payload 中的 `role`/`tenantId` 等，**不查库**
- 默认过期约 `7d`（`configuration.ts`）
- 禁用校验主要在登录时 `assertActive`

**风险：** 已禁用用户或已降权用户在 token 有效期内仍可按旧角色访问。

### 6.7 报表和支付是否为 Mock？

**是（部分）。**

- 报表：Admin `ReportIndex` + `components/report/mock.ts`（明确 Mock）
- Dashboard API：真实聚合（与报表页两套）
- 支付：Billing `payChannel: 'MOCK'`；UI「模拟支付」

### 6.8 自动化测试覆盖？

**极弱。**

- 仅 `server/test/app.e2e-spec.ts` 测 `/api/health`
- 无业务 `*.spec.ts` 单元测试（jest 配置存在但无用例文件）

---

## 7. 可保留 / 需重构 / 应废弃

### 可保留（底座）

- `Tenant`、JWT 登录骨架、`RolesGuard`、操作日志、Health
- `Plan` / `Subscription` / 配额思路（需换成真支付与权益模型）
- 部署与 CI 骨架（`deploy/`、`.github/workflows/verify.yml`、`scripts/verify-project.mjs`）
- Dashboard 真实聚合模式（可演进为经营看板）

### 需重构

- `Order` / `OrderItem`：**不可原地改造成交易单**；新建 TradeOrder 等；旧表只读保留
- `Product`：演进为 SPU/SKU + 类目 + 库存
- Miniapp：**全面重建**为消费者商城 IA（非在旧员工 Tab 上打补丁）
- 平台能力：新建 `platform-admin/` + PlatformUser，与 `admin/` Staff 隔离
- 租户隔离：统一中间件/扩展；并引入独立 Store
- JWT：校验时查库或短 TTL + 吊销
- 微信登录：去掉 Demo 绑定；员工与消费者分离
- 交易支付：微信支付 API v3 + PaymentProvider；Billing MOCK 仅非生产

### 应废弃或降级为可选模块（结合已确认决策）

- 以「销售跟进成交」为主路径的产品叙事（主流程废弃；**代码/数据迁移期保留**，商城验收后菜单隐藏）
- Admin 报表 Mock 页（或改为接真实 TradeOrder/Payment 数据）
- 空 `UserModule`
- 生产环境 Demo 微信绑定与默认弱口令 Seed 路径（文档化风险；Phase 0 修复）
- 将现 CRM `Customer` 直接等同于「商城消费者」——语义不同，需 **ConsumerIdentity / StoreMember**
- 将现 CRM `Order` 直接改造成交易单——**禁止**；须新建 TradeOrder 域
- 商家移动工作台塞进消费者 miniapp——**禁止**；未来若需要则为独立 Merchant Assistant

---

## 8. 测试、部署与校验脚本（现状）

| 项 | 路径 | 作用 |
|----|------|------|
| 根校验 | `npm run verify` → `scripts/verify-project.mjs` | prisma validate/generate、三端 build |
| 生产审计 | `scripts/audit-production.mjs` | 严格 high/critical |
| 审计门禁 | `scripts/audit-production-gate.mjs` + allowlist | Task 19-D3 临时接受 vite 残留 |
| CI | `.github/workflows/verify.yml` | verify / migration-check / dependency-audit |
| 部署 | `deploy/README.md` 等 | Nginx + systemd 示例 |

---

## 9. 审计总结（给产品与架构决策）

1. **产品错位已坐实**：代码交付的是 CRM，目标是电商 SaaS —— 不能靠「继续加 CRM 页面」到达目标。  
2. **交易安全未达标**：金额客户端可控、库存不扣、单号弱、支付 Mock —— 不可作为真钱交易上线。  
3. **身份模型不足**：只有租户员工 `User`；无平台运营用户、无消费者身份。  
4. **SaaS 订阅有雏形但不够**：缺店铺、权益细项、用量、真支付。  
5. **可演进路径存在**：Tenant/Auth/Billing 骨架可复用；Order/Product/小程序需按商城域重建或大幅改造。

---

*本文件为只读审计产出。未修改任何业务代码、Schema、依赖或 Git 历史。*
