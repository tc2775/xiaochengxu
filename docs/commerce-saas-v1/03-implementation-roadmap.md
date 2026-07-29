# 03 — 实施路线图（Implementation Roadmap）

> 目标：可执行、可验收、可拆给 Cursor 逐条推进。  
> **禁止**一次性重写整个仓库。每个小任务应单一目标、边界清晰、可独立验证。  
> 分支：`commerce-saas-v1`；CRM 基线标签：`crm-demo-baseline`。  
> **第一个代码阶段不是开发商城页面**，顺序见下文「Phase 0 执行顺序」。

---

## 总览

| 阶段 | 名称 | 用户价值 |
|------|------|----------|
| **Phase 0** | 测试基线 → 安全修复 → 身份/Store/交易边界 | 可回归、堵住高风险、立好商城地基 |
| **Phase 1** | 最小可交易商城 | 商家能卖、消费者能买、能微信支付发货售后 |
| **Phase 2** | 会员与基础营销 | 提升复购与转化 |
| **Phase 3** | 多门店、装修、分销、开放平台 | 规模化与生态 |

依赖关系：Phase 0 → Phase 1 → Phase 2 → Phase 3。  
Phase 1 未验收前，不启动 Phase 2 主开发。

### Phase 0 执行顺序（强制）

编码阶段必须按下列顺序推进，**禁止**一开始就做商城页面。  
交易金额、库存预占、状态机以 **`04-trade-state-machines.md`** 为准。

1. **P0-T01** → **P0-T02**：测试基线与 CI 门禁  
2. **P0-S01** → **P0-S02** → **P0-S03** → **P0-S04**：安全与旧 CRM 只读隔离  
3. **P0-B01** → **P0-B06**：金额/单号约定、隔离、Store、身份、交易 Schema、PaymentProvider  
4. **再进入** Phase 1（商品与交易闭环）

**明确废弃（不再投入）**：修复旧 CRM Order 的服务端计价、库存扣减、按日计数订单号。  
这些风险通过 **P0-S03 只读隔离** 处理，新规则落在 TradeOrder（`04` + P0-B01/B05）。

---

## Phase 0 — 测试基线、安全修复与交易地基

### 阶段目标

- 先有可跑的自动化测试安全网与 CI 门禁  
- 堵住微信 Demo 绑定、JWT 失效滞后、生产 Mock 支付  
- **旧 CRM Order 只读隔离**（不修其计价/库存/单号）  
- 落地金额「分」、全局订单号约定、Tenant/Store 隔离、身份边界、Trade/Payment/Inventory Schema、PaymentProvider + Fake  
- **不**交付消费者商城完整 UI（属 Phase 1）

### 后端模块

- 测试基线；auth 去 Demo；JWT 查库；CRM Order 写路径冻结  
- 约定与 schema：金额分、orderNo、Store、身份边界、Trade* / Payment / Inventory  
- PaymentProvider 接口 + 仅测试可用的 Fake（正式微信 v3 在 Phase 1）

### Admin / Miniapp

- Phase 0 **不**重建商城页面  
- CRM 菜单迁移期仍可存在（查询只读）；待 Phase 1 验收后再隐藏  

### 数据库变更

- 引入 `Store`（每 Tenant 默认一店）；**不删** CRM 表  
- Phase 0 末落地 TradeOrder/Payment/Inventory 等新表（见 P0-B05）  
- 旧 `Order`：**只读**，不改造成 TradeOrder  

### API

- 加固 auth；冻结 CRM order 写接口  
- Store / 身份 / 交易域 API 可先骨架  

### 测试要求

- auth / CRM order 只读 / 租户隔离 / Fake Provider 合同测试  
- 交易状态机与预占库存的完整 e2e 属 Phase 1（以 `04` 为准）  

### 验收标准

- [ ] 自动化测试基线纳入 CI（不仅 health）  
- [ ] 生产配置下微信不再绑定 demo sales  
- [ ] 禁用用户 / 角色变更即时生效  
- [ ] CRM Order 新增/修改/删除被拒绝；查询仍可用；不计入新商城 GMV  
- [ ] 生产拒绝 Mock 支付 / 前端直标已付  
- [ ] Store 默认店存在；Tenant≠Store；三类身份边界清晰  
- [ ] Trade/Payment/Inventory Schema 与 `04` 字段对齐（分、预占、状态枚举）  
- [ ] Fake Provider 仅测试可用；`npm run verify` 通过  

### 主要风险

- 冻结 CRM 写影响 Demo「开单」演示（可接受，安全优先）  
- JWT 查库增加压力  
- Schema 大迁移需分批回滚预案  

### Phase 0 可执行小任务（强制顺序）

> Task 0.3 **只更新本路线图**；下列任务**禁止在本轮执行编码**。

#### P0-T01：后端测试目录与关键回归基线

| 项 | 内容 |
|----|------|
| **目标** | 建立 server 单测/e2e 目录约定与至少一条可跑的关键回归样例 |
| **修改范围** | `server/test/*`（或约定目录）、`server/package.json` scripts、必要时根 scripts |
| **禁止修改** | 业务逻辑大改；Prisma Schema；Admin/Miniapp 业务页；无关依赖升级 |
| **测试方式** | 本地 `npm test` / e2e 命令可绿 |
| **验收标准** | 目录约定成文；至少 1 条关键用例稳定通过；文档说明如何新增用例 |
| **前置依赖** | 无 |

#### P0-T02：CI 测试门禁

| 项 | 内容 |
|----|------|
| **目标** | CI 必须跑关键测试，失败阻断合并 |
| **修改范围** | `.github/workflows/verify.yml`（及必要的 CI 脚本） |
| **禁止修改** | 业务代码；放宽现有 verify/audit 门禁语义 |
| **测试方式** | 推送/PR 触发 workflow；故意失败用例应红 |
| **验收标准** | verify（或独立 job）含测试步骤；主分支保护可依赖该门禁 |
| **前置依赖** | P0-T01 |

#### P0-S01：禁止生产环境微信 Demo 账号绑定

| 项 | 内容 |
|----|------|
| **目标** | 生产环境微信登录不得绑定 demo `sales` 等占位账号 |
| **修改范围** | `server` auth 相关（如 `auth.service.ts`）、环境配置与文档说明 |
| **禁止修改** | 消费者商城登录（尚未实现）；无关模块重构 |
| **测试方式** | 单测：production + 未绑定 openid → 失败；非 production 行为按开关明确 |
| **验收标准** | 生产强制关闭 Demo 绑定；无「悄悄挂到 sales」路径 |
| **前置依赖** | P0-T02（建议有测试后再改安全路径） |

#### P0-S02：JWT 账号禁用和角色变更及时生效

| 项 | 内容 |
|----|------|
| **目标** | validate 时查库校验 status/role/tenantId，或使用 `tokenVersion` 使旧令牌失效 |
| **修改范围** | `jwt.strategy.ts`（及必要的 User/Staff 字段、登出/改密版本递增） |
| **禁止修改** | 放宽鉴权；三类身份打通伪装 |
| **测试方式** | 单测：禁用后立即 401；改角色后权限与 JWT 声明一致 |
| **验收标准** | 禁用/关键角色变更无需等 token 自然过期即可生效 |
| **前置依赖** | P0-S01 |

#### P0-S03：旧 CRM 订单只读隔离

| 项 | 内容 |
|----|------|
| **目标** | 保留旧表和查询；禁止新增、修改、删除旧 CRM Order；不参与新商城 GMV/库存/支付/报表；不改造成 TradeOrder；有明确 Legacy 标识与测试 |
| **修改范围** | CRM `order` 模块写路径（Controller/Service）、Admin/Miniapp 对应写入口守卫或下线、必要时只读 API 标注 `legacy` |
| **禁止修改** | **不得**修复旧 CRM 服务端计价、库存扣减、按日计数订单号；**不得**把旧 Order 迁成 TradeOrder；**不得**删表 |
| **测试方式** | 单测/e2e：POST/PATCH/DELETE 旧订单 → 拒绝；GET 仍可用；报表路径断言不含 CRM Order |
| **验收标准** | 写全部拒绝；读可用；Legacy 标识清晰；新商城指标口径文档声明排除 CRM Order |
| **前置依赖** | P0-S02 |

#### P0-S04：生产环境禁止 Mock 支付

| 项 | 内容 |
|----|------|
| **目标** | 生产拒绝 Billing/交易路径的 MOCK 与前端直标已付 |
| **修改范围** | `billing.service.ts`（及任何 mock pay 入口）、Admin 生产行为守卫 |
| **禁止修改** | 在本任务实现真实微信 v3 交易支付（属 Phase 1）；放宽生产 Mock |
| **测试方式** | 单测：`NODE_ENV=production` 调 MOCK → 拒绝；非生产行为明确 |
| **验收标准** | 生产无法 Mock 入账；无前端「标记已支付」可信路径 |
| **前置依赖** | P0-S03 |

#### P0-B01：金额「分」与全局订单号基础约定

| 项 | 内容 |
|----|------|
| **目标** | 固化整数「分」字段命名与 TradeOrder 对外 orderNo 算法约定（ULID/UUIDv7/雪花等）；禁止 count+1 |
| **修改范围** | 以文档/`04` 为准落地实现约定（共享常量、orderNo 生成器骨架、测试）；可为后续 Schema 准备类型/工具，**不**改旧 CRM 单号逻辑（已只读） |
| **禁止修改** | 修复或复用旧 CRM 按日计数单号；业务优惠计价 |
| **测试方式** | 单测：分运算无浮点；orderNo 唯一性/冲突重试；不暴露日销量或自增主键 |
| **验收标准** | 约定与 `04` §1、§4 一致；生成器可测；唯一约束策略写清 |
| **前置依赖** | P0-S04 |

#### P0-B02：Tenant/Store 强制隔离机制

| 项 | 内容 |
|----|------|
| **目标** | Prisma 扩展或强制 helper：查询/写入必须带正确 tenantId/storeId |
| **修改范围** | prisma client extension / 中间件、核心 service 接入点、隔离测试 |
| **禁止修改** | 把 Tenant 与 Store 永久合并；跨租户「超级查询」无审计入口 |
| **测试方式** | 单测：漏写/错写 storeId 或 tenantId → 失败或空结果（按设计） |
| **验收标准** | 隔离机制可测、可审；文档说明上下文来源（Staff/Consumer/Platform） |
| **前置依赖** | P0-B01 |

#### P0-B03：Store 与默认店铺

| 项 | 内容 |
|----|------|
| **目标** | 新增 Store；每个 Tenant 有且可创建默认店；P1 UI 可强制一店但模型分离 |
| **修改范围** | `schema.prisma`、migration、seed、最小 Store 查询 API |
| **禁止修改** | 删除 CRM 表；把业务数据硬编码进 Tenant 字段冒充门店 |
| **测试方式** | migrate + seed；断言默认店存在；Tenant≠Store |
| **验收标准** | 新 Tenant 有默认 Store；模型可扩展多店 |
| **前置依赖** | P0-B02 |

#### P0-B04：PlatformUser、Staff、ConsumerIdentity 身份边界

| 项 | 内容 |
|----|------|
| **目标** | 三类身份边界清晰：JWT 受众分离；模块骨架；平台端与商家端不可伪装互通 |
| **修改范围** | server 模块目录、鉴权守卫约定、必要的 Schema 字段/表（可最小）、文档交叉引用 `02` |
| **禁止修改** | 实现完整 platform-admin UI；打通 Staff token 访问消费者或平台能力 |
| **测试方式** | 编译 + 鉴权单测（错误 audience 拒绝） |
| **验收标准** | 边界评审通过；token 受众分离有测试 |
| **前置依赖** | P0-B03 |

#### P0-B05：TradeOrder/Payment/Inventory 等新交易领域 Schema

| 项 | 内容 |
|----|------|
| **目标** | 按 `02` + `04` 落地 TradeOrder/Item、Payment/Transaction、Inventory/Ledger、Shipment、AfterSale、Refund 等 P0 必需表与枚举 |
| **修改范围** | `schema.prisma`、migration；可选空 repository 烟测 |
| **禁止修改** | 把旧 CRM Order 改造成 TradeOrder；实现完整下单/支付业务逻辑（属 Phase 1）；物理删已被引用策略在应用层 Phase 1 落实即可，Schema 侧禁止 cascade 乱删 |
| **测试方式** | migrate 成功；字段含分金额、预占库存、orderNo 唯一、状态枚举与 `04` 对齐 |
| **验收标准** | Schema 评审对照 `04` 通过；旧 CRM 表仍在 |
| **前置依赖** | P0-B04 |

#### P0-B06：PaymentProvider 接口与仅测试可用的 Fake Provider

| 项 | 内容 |
|----|------|
| **目标** | 抽象 PaymentProvider；Fake 支持下单/回调/关单/退款合同；生产不可注册 Fake 为默认渠道 |
| **修改范围** | payment 抽象模块、FakeProvider、合同单测 |
| **禁止修改** | 生产启用 Fake；跳过验签/金额校验的「便捷」实现；完整微信 v3（Phase 1） |
| **测试方式** | 合同单测：幂等键、重复回调、关单与支付竞争接口形状 |
| **验收标准** | Fake 仅测试/非 production；接口覆盖 `04` 所需操作；CI 可跑合同测 |
| **前置依赖** | P0-B05 |

### Phase 0 任务 ID 映射（修订前 → 修订后）

| 修订前 | 修订后 | 说明 |
|--------|--------|------|
| P0-T01 / P0-T02 | **P0-T01 / P0-T02** | 保留，细化验收 |
| P0-S01 Demo 绑定 | **P0-S01** | 保留 |
| P0-S02 JWT | **P0-S02** | 保留 |
| P0-S03 CRM 服务端重算金额 | **删除** → 由 **P0-S03 只读隔离** 替代 | 不修旧计价 |
| P0-S04 CRM 安全订单号 | **删除** | 新单号在 **P0-B01** + TradeOrder |
| P0-S05 CRM 扣库存或冻结 | **合并进 P0-S03** | 只做只读，不修扣库存 |
| P0-S06 禁 Mock | **P0-S04** | 序号前移 |
| P0-B01 Store | **P0-B03** | 顺序调整：约定与隔离先于 Store |
| P0-B02 身份边界 | **P0-B04** | |
| P0-B03 TradeOrder Schema + 只读 | Schema → **P0-B05**；只读 → **P0-S03** | 拆分 |
| P0-B04 PaymentProvider | **P0-B06** | |
| P0-B05 租户隔离 | **P0-B02** | 提前 |
| P0-B06 金额分约定 | **P0-B01** | 提前，并含全局 orderNo |

---

## Phase 1 — 最小可交易商城

### 用户价值

商家完成开店上架；消费者完成购买与 **微信支付 API v3**；商家发货；基础售后可退款。

### 后端模块（新建/重构）

- catalog（类目/SPU/SKU/库存）  
- cart、trade（TradeOrder）、payment（微信 v3 + Fake）、fulfillment、aftersale  
- consumer-auth、member  
- merchant-staff（演进 User）  
- **`platform-admin` 独立应用**（最小 API + 前端）  
- billing（订阅权益对齐商城）  

### Admin 页面（`admin/`）

- 商品列表/编辑、库存  
- 交易订单列表/发货  
- 售后处理  
- 店铺设置、员工  
- 会员列表  
- 经营概览（支付 GMV）  
- **验收后隐藏** CRM 客户/销售/跟进菜单  

### Miniapp 页面（消费者，重建）

必含：首页、分类、商品详情、购物车、确认订单、地址、支付结果、订单中心、订单详情、基础售后。  
**不含**员工工作台/我的客户/销售业绩。商家移动工作台 **非 P1**。

### 平台端（`platform-admin/`）

商家列表/详情、开通禁用、店铺状态、套餐与订阅查看、基础审计。

### 数据库变更

- 按 `02-domain-model-and-migration.md` 落地 P1 必需表  
- 旧 CRM Order **只读保留**  

### API（示例前缀）

- `/catalog/*` `/cart/*` `/trade/*` `/pay/*` `/fulfillment/*` `/aftersale/*` `/consumer/auth/*` `/platform/*`  

### 测试要求

- 严格按 `04`：下单预占、支付确认/释放、超时先关微信单、回调与超时竞争、退款幂等、退货入库不自动加库存  
- 签名/金额校验；租户与店铺隔离；Fake + 微信沙箱策略  

### 验收标准

- [ ] 完整走通：上架→加购→**微信 v3 支付**→发货→（可选）售后退款  
- [ ] 状态机与库存流水符合 `04`  
- [ ] 生产无 Mock 直标已支付；测试可用 Fake  
- [ ] GMV 仅统计 TradeOrder 支付成功；CRM Order 不计入  
- [ ] Admin 已隐藏 CRM 主菜单（或等价不可达）  
- [ ] verify + 交易 e2e 通过  

### 依赖

- Phase 0 全部完成（T01–T02、S01–S04、B01–B06）  
- 蓝图 `04` 已产品验收  

### 主要风险

- 微信支付商户号与小程序资质  
- Miniapp 全面重建工作量大  
- 预占与超时/回调并发  

### Phase 1 可执行小任务列表

| ID | 任务 | 修改边界 | 验证 |
|----|------|----------|------|
| **P1-01** | Catalog Schema 补齐（若 P0-B05 未含）：Category + SPU + SKU；Inventory 对齐 `04` | prisma | migrate；CRUD |
| **P1-02** | 商品管理 API + Admin；商品状态机 DRAFT/ON_SALE/… | catalog + admin | 非法转换拒绝 |
| **P1-03** | Schema：ConsumerIdentity + StoreMember + Address（若未在 P0） | migration | 创建成功 |
| **P1-04** | 消费者微信登录 API（与 Staff 分离） | consumer-auth | consumer token |
| **P1-05** | Cart API | cart | 加购改删 |
| **P1-06** | TradeOrder 下单（服务端计价+事务预占+快照+orderNo） | trade | 篡改价失败；超卖失败 |
| **P1-07** | 微信支付 API v3 + 回调/关单/超时竞争（`04` §3、§7） | payment | 重复通知安全；竞争唯一终态 |
| **P1-08** | Miniapp 重建：首页/分类/商详/购物车/确认订单/地址/支付结果/订单/售后 | miniapp | 走通购物 |
| **P1-09** | 发货 + Shipment 状态机；自动确认收货任务 | fulfillment | 运单可见；未支付不可发 |
| **P1-10** | AfterSale + Refund 状态机；退货入库确认加库存 | aftersale | 幂等；退款不加库存 |
| **P1-11** | 创建 `platform-admin/` 最小前端+平台 API | platform-admin + server | 开通/禁用商户 |
| **P1-12** | Admin 主菜单切商城 IA；隐藏 CRM 客户/销售/跟进 | admin router | 菜单符合决策 |
| **P1-13** | PlanEntitlement / Subscription 状态机对齐 `04` | billing | 超限拒绝；宽限期 |
| **P1-14** | 交易域 e2e + Fake/微信沙箱策略入 CI | test + workflow | CI 绿 |
| **P1-15** | GMV/转化仅基于 TradeOrder+Payment | dashboard/report | 指标正确 |

---

## Phase 2 — 会员和基础营销

### 用户价值

提升复购与客单价。

### 范围摘要

- 会员等级/积分  
- 优惠券、满减  
- 真实经营报表替换 Mock  
- 订阅消息  
- 若做商家移动履约 → **独立 Merchant Assistant**（非消费者 miniapp）  

### 验收（摘要）

- 优惠券服务端计价正确；报表来自支付成功；复购率可统计  

### 风险

- 优惠与库存并发  

---

## Phase 3 — 多门店、装修、分销、开放平台

### 用户价值

连锁与生态扩张。

### 范围摘要

- 一商户多 Store；员工按店授权  
- 店铺装修、分销、Open API  

### 验收（摘要）

- 多店不串店；开放平台鉴权与配额  

### 风险

- 复杂度陡增  

---

## 跨阶段工程约束（写给执行者）

1. 在 `commerce-saas-v1` 分支开发；保留 `crm-demo-baseline` 可回退对照。  
2. 每任务单一目标；不混入无关重构。  
3. 不 `audit fix --force`；不擅自升 Uni/Vite 大版本（Task 19-D3）。  
4. Mock 支付不得进入生产验收；不得前端直标已支付。  
5. 不删除 CRM 旧表直至产品书面批准 migration 清理。  
6. `platform-admin/` 与 `admin/` 身份边界不得打通伪装。  

---

## 建议的迭代节奏

| 周次（示意） | 焦点 |
|--------------|------|
| W1 | P0-T01/T02 + P0-S01–S04 |
| W2 | P0-B01–B06（约定、隔离、Store、身份、Schema、Fake） |
| W3–W6 | Phase 1 商品+消费者+下单预占 |
| W7–W8 | Phase 1 微信 v3 支付+发货+售后+platform-admin |
| W9 | 菜单切换、隐藏 CRM、验收 |
| 之后 | Phase 2 |

---

*本文件为实施蓝图。Task 0.3 修订 Phase 0（废弃修旧 CRM 计价/库存/单号，改为只读隔离）。本轮仅文档；未修改业务代码、Schema、依赖，且未 commit/push。*
