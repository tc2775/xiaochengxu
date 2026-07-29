# 02 — 领域模型与迁移策略（Domain Model & Migration）

> 本轮只设计，**不生成 Prisma migration，不改 schema**。  
> 金额策略：统一使用整数「分」。交易状态机与库存预占细则见 **`04-trade-state-machines.md`**（Task 0.3）。

---

## 1. Tenant / Merchant / Store 边界（已确认）

| 概念 | 含义 | P1 |
|------|------|-----|
| **Tenant（DB 表名）** | 与产品术语 **Merchant Organization（商家组织）** 等价；计费与签约主体 | 必需；**暂不改表名** |
| **Store** | 独立店铺经营单元；**不得与 Tenant 永久合并** | 必需；界面可限制一 Tenant 一店 |
| **Platform** | 平台本身；运营账号走 `PlatformUser` | 独立于 Tenant |

### 1.1 已确认关系规则

1. 产品对外统一称「商家组织 Merchant」；代码/DB 内部暂时保留 `Tenant`。  
2. 约定：**`Tenant = Merchant Organization`**。  
3. 必须新增独立 **`Store`**；P1 UI 可限制单店，但 **schema 与服务层按多店可扩展设计**（`storeId` 明确存在）。  
4. 计费绑在 **Tenant**；商品、库存、交易订单、店铺会员绑在 **Store**（并冗余 `tenantId` 便于隔离与汇总）。  
5. 所有交易、商品、库存、会员数据必须能回答：属于哪个 Tenant、哪个 Store。

规则摘要：

- 计费绑在 **Merchant（Tenant）**；  
- 交易绑在 **Store**；  
- 未来多店：同一 Tenant 下多个 Store，数据按 `storeId` 隔离，Tenant 级汇总。

---

## 2. 身份分离原则（已确认：完全分离）

| 身份 | 实体 | 说明 |
|------|------|------|
| 平台运营 | `PlatformUser` | 仅登录 `platform-admin/`；**不可**伪装为商家 Staff |
| 商家员工 | `Staff`（可由现 `User` 演进） | 仅登录 `admin/`；与消费者、平台用户分离 |
| 消费者 | `ConsumerIdentity` | 仅登录消费者 `miniapp/`；可在多店成为 `StoreMember` |

### 2.1 强制分离清单

- **Staff 与 ConsumerIdentity 完全分离**（不同表、不同 JWT 受众、不同权限模型）。  
- **PlatformUser 与商家员工完全分离**（不同应用、不同身份边界）。  
- **禁止**用现 `User` + Demo 微信绑定冒充消费者。  
- CRM 销售线索 `Customer` **不是** `StoreMember` / 消费者。

---

## 2.5 CRM Order 与 TradeOrder 完全分离（已确认）

| 模型 | 性质 | 迁移期策略 |
|------|------|------------|
| 旧 `Order` / `OrderItem` | 销售 CRM 订单 | **只读保留**；不改造成交易单；不计入 GMV/库存/支付/经营报表 |
| `TradeOrder` / `TradeOrderItem` | 正式交易订单 | **新建**；服务端计价、快照、锁库存 |
| `Payment` / `Shipment` / `AfterSale` | 交易配套 | **新建**；与 CRM Order 无写入耦合 |

当前 **不得删除**旧 CRM 订单表或数据；若确认仅为 Seed/Demo，可在备份后经正式 migration 清理。

---

## 3. 目标实体说明书

下列「范围」：`platform` / `tenant` / `store` / `consumer`。

### 3.1 PlatformUser

- **含义**：平台运营账号  
- **关键字段**：id, username, passwordHash, name, status, createdAt  
- **范围**：platform  
- **关系**：操作平台审计日志  
- **P1**：建议必需（至少 1 个超级管理员）  
- **现有**：无 → **新建**

### 3.2 Merchant / Organization（现 Tenant）

- **含义**：商家组织  
- **关键字段**：id, name, logo, contactName, contactPhone, status, createdAt  
- **范围**：tenant  
- **关系**：1:N Store；1:N Staff；1:1 Subscription；1:N BillingOrder  
- **P1**：必需  
- **现有**：`Tenant` → **复用并演进**；**DB 表名暂保留 `Tenant`**；产品术语称 Merchant Organization

### 3.3 Store

- **含义**：店铺  
- **关键字段**：id, tenantId, name, logo, status, isDefault, createdAt  
- **范围**：tenant + store  
- **关系**：归属 Merchant；拥有商品/订单/会员  
- **P1**：必需（默认单店）  
- **现有**：无 → **新建**

### 3.4 Staff

- **含义**：商家员工  
- **关键字段**：id, tenantId, name, username, passwordHash, mobile, status, openid?  
- **范围**：tenant  
- **关系**：N:N Role（StaffRole）；可授权到 Store（P1 可默认全店）  
- **P1**：必需  
- **现有**：`User` → **迁移/重命名演进**（保留 RBAC 思路）

### 3.5 Role / Permission / StaffRole

- **含义**：角色、权限点、员工角色绑定  
- **关键字段**：Role(code,name)；Permission(code,name)；StaffRole(staffId,roleId)  
- **范围**：tenant 或 platform 模板 + tenant 覆盖  
- **P1**：必需（可先内置角色：店长/客服/仓管，权限码硬编码映射，表结构仍建议落地）  
- **现有**：仅 `UserRole` 枚举 → **扩展为表或先枚举+后续表**

### 3.6 ConsumerIdentity

- **含义**：消费者全局身份（跨店）  
- **关键字段**：id, wxOpenId, wxUnionId?, nickname, avatar, status  
- **范围**：consumer（平台级身份）  
- **关系**：1:N StoreMember  
- **P1**：必需  
- **现有**：无（勿复用 CRM User）→ **新建**

### 3.7 StoreMember

- **含义**：某店铺的会员关系  
- **关键字段**：id, storeId, consumerId, joinedAt, level?, mobile?  
- **范围**：store  
- **关系**：ConsumerIdentity N:N Store  
- **P1**：必需  
- **现有**：无；CRM `Customer` **不是**同类 → Customer **降级/废弃主路径** 或后续作「导购线索」可选

### 3.8 Category

- **含义**：店铺商品类目  
- **关键字段**：id, storeId, name, parentId?, sort, status  
- **范围**：store  
- **P1**：必需（可先单级）  
- **现有**：无 → **新建**

### 3.9 ProductSPU

- **含义**：标准产品单元（标题、主图、详情、类目）  
- **关键字段**：id, storeId, categoryId, name, description, mainImage, status, createdAt  
- **范围**：store  
- **关系**：1:N ProductSKU  
- **P1**：必需  
- **现有**：`Product` 扁平模型 → **拆分迁移** 为 SPU/SKU

### 3.10 ProductSKU

- **含义**：可售卖规格（价格、条码、规格值）  
- **关键字段**：id, spuId, storeId, skuCode, specsJson, priceCents, status  
- **范围**：store  
- **关系**：1:1 Inventory（或内嵌库存字段，推荐独立 Inventory）  
- **P1**：必需  
- **现有**：部分在 Product.price/stock → **迁移**

### 3.11 Inventory

- **含义**：SKU 库存（**下单预占**模型，详见 `04` §2）  
- **关键字段**：id, skuId, storeId,  
  `onHandQuantity`, `reservedQuantity`,  
  `availableQuantity`（派生：`onHandQuantity - reservedQuantity`）,  
  `version`  
- **配套**：`InventoryLedger` 流水（RESERVE / CONFIRM_SALE / RELEASE / RETURN_IN / RELEASE_SALE 等），禁止只改数字  
- **范围**：store  
- **P1**：必需  
- **现有**：`Product.stock` → **迁移到新模型**（勿在旧 CRM 订单上修库存）

### 3.12 Cart / CartItem

- **含义**：购物车  
- **关键字段**：Cart(storeId, consumerId)；CartItem(skuId, quantity)  
- **范围**：store + consumer  
- **P1**：必需  
- **现有**：无 → **新建**

### 3.13 Address

- **含义**：消费者收货地址  
- **关键字段**：id, consumerId, name, mobile, province, city, district, detail, isDefault  
- **范围**：consumer（下单时快照到订单）  
- **P1**：必需  
- **现有**：无 → **新建**

### 3.14 TradeOrder / TradeOrderItem

- **含义**：正式交易订单与明细（**与 CRM `Order` 完全分离**）  
- **关键字段（订单）**：id（内部主键）, orderNo（对外唯一，ULID/UUIDv7/雪花等，禁止 count+1）,  
  tenantId, storeId, consumerId,  
  status（见 `04` §6）,  
  refundStatus（NONE|PARTIAL|FULL）, afterSaleStatus（NONE|IN_PROGRESS|COMPLETED）,  
  goodsAmountCents, shippingAmountCents, discountAmountCents（P1=0）,  
  payableAmountCents, paidAmountCents, refundedAmountCents,  
  payExpireAt（默认下单+15 分钟）,  
  addressSnapshotJson, buyerRemark, paidAt, shippedAt, completedAt  
- **关键字段（明细）**：skuId, spuId, titleSnapshot, specSnapshot, imageSnapshot,  
  unitPriceCents, quantity, lineAmountCents  
- **范围**：store（tenantId 冗余）  
- **规则**：服务端重算金额；快照；前端只传 SKU+数量；预占库存在创建事务内完成（`04` §1–§2）  
- **P1**：必需  
- **现有**：旧 `Order` **只读隔离**；本实体 **新建**

### 3.15 Payment / PaymentTransaction

- **含义**：支付单与渠道流水（状态见 `04` §7–§8）  
- **关键字段**：Payment(tradeOrderId, amountCents, channel, status, outTradeNo, refundedAmountCents)；  
  Transaction(paymentId, type, externalTxnNo, idempotencyKey, status, errorSummary)  
- **范围**：store/tenant  
- **规则**：微信 API v3；验签；金额校验；幂等；同一订单仅一笔有效待支付 Payment；Fake 仅测试  
- **P1**：必需  
- **现有**：BillingOrder.MOCK ≠ 交易支付 → **新建**

### 3.16 Shipment

- **含义**：发货单  
- **关键字段**：id, orderId, companyCode, trackingNo, shippedAt, status  
- **范围**：store  
- **P1**：必需  
- **现有**：无 → **新建**

### 3.17 Refund / AfterSale

- **含义**：售后与退款  
- **关键字段**：AfterSale(orderId, type, reason, status)；Refund(afterSaleId, amountCents, status, channelRefundNo, idempotencyKey)  
- **范围**：store  
- **规则**：退款回调幂等  
- **P1**：必需（最小状态机）  
- **现有**：OrderStatus.REFUND 过于粗糙 → **新建**

### 3.18 Plan / PlanEntitlement

- **含义**：套餐与权益项  
- **关键字段**：Plan(name, priceCents, status)；Entitlement(planId, code, limitValue)  
- **范围**：platform  
- **P1**：必需  
- **现有**：`Plan` 含 maxCustomers/maxUsers → **演进**为 Entitlement；客户数权益对商城改为商品数/订单量等

### 3.19 Subscription

- **含义**：商户订阅  
- **关键字段**：tenantId, planId, status, startedAt, expiredAt, autoRenew  
- **范围**：tenant  
- **P1**：必需  
- **现有**：`Subscription` → **复用演进**

### 3.20 UsageRecord

- **含义**：用量计量（订单数、短信等）  
- **关键字段**：tenantId, storeId?, metricCode, quantity, period  
- **范围**：tenant  
- **P1**：建议有（至少订单量/商品数可用实时 count 代替，P1.5 落表）  
- **现有**：无 → **新建（可延后）**

### 3.21 OperationLog

- **含义**：操作审计  
- **关键字段**：actorType, actorId, tenantId?, action, resource, ip, createdAt  
- **范围**：platform/tenant  
- **P1**：必需  
- **现有**：`OperationLog` → **复用扩展** actorType

### 3.22 现有 CRM 实体处理

| 现有 | 策略 |
|------|------|
| Customer / FollowRecord / SalesProfile | **主路径废弃**；可选 Legacy 保留表，不进入 P1 商城菜单 |
| Product | **拆分迁移**到 SPU/SKU/Inventory |
| Order / OrderItem（CRM） | **只读保留、禁止删除**；**不**改为 TradeOrder；不计入新 GMV |
| BillingOrder | **保留**为「买套餐」订单，与 TradeOrder 分离 |

---

## 4. 关键设计约束（必须写入实现规范）

细则以 **`04-trade-state-machines.md`** 为准。摘要：

1. **前端不能决定最终成交价**；只提交 SKU ID + 数量。  
2. **P1 无优惠**：`discountAmountCents = 0`；  
   `payableAmountCents = goodsAmountCents + shippingAmountCents`。  
3. **金额用分（整数）**；支付回调金额必须等于待支付额。  
4. **库存下单预占**：事务内条件更新；支付成功确认；取消/关单释放；退货入库商家确认后才加 `onHandQuantity`；未发货仅退款走销售回滚流水。  
5. **超时不得直接放库存**：先关微信单/查单，再取消并释放。  
6. **TradeOrder.orderNo** 全局唯一安全算法；禁止 count+1；与 CRM 单号无关。  
7. **支付/退款幂等** + 完整状态机（见 `04`）。  
8. **多租户+多店铺隔离**：Prisma 扩展强制 `tenantId`/`storeId`；三类身份 JWT 分离。  
9. **JWT**：禁用/改角色查库或 `tokenVersion`。  
10. **旧 CRM Order**：只读隔离，不修复其计价/库存/单号。

---

## 5. 迁移原则（不落 migration 的执行指引）

| 阶段 | 策略 |
|------|------|
| Phase 0 | CRM Order 只读隔离；Store；身份边界；Trade/Payment/Inventory Schema；**不**修旧单计价/库存/单号 |  
| Phase 1 | 商品与交易闭环按 `04` 状态机实现 |  
| 数据 | 旧 CRM 表保留；确认仅 Demo 后可另案 migration 清理 |

---

## 6. 实体关系简图（逻辑）

```text
PlatformUser（platform-admin；与 Staff/Consumer 完全分离）
Merchant(Tenant) ─┬─ Store ─┬─ Category ─ ProductSPU ─ ProductSKU ─ Inventory
                  │         ├─ Cart ─ CartItem
                  │         ├─ TradeOrder ─ TradeOrderItem
                  │         │      ├─ Payment ─ PaymentTransaction
                  │         │      ├─ Shipment
                  │         │      └─ AfterSale ─ Refund
                  │         └─ StoreMember ─ ConsumerIdentity ─ Address
                  ├─ Staff ─ StaffRole ─ Role ─ Permission
                  └─ Subscription ─ Plan ─ PlanEntitlement
（旁路只读：legacy CRM Order / Customer / FollowRecord — 不接入交易域）
```

---

*本文件仅设计。未修改 Prisma Schema，未创建 migration。*
