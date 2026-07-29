# 04 — 交易状态机与库存/支付规则（Trade State Machines）

> 本文档为 Task 0.3 固化产物。进入 Phase 0/1 交易相关编码前，必须以本文为准。  
> 分支：`commerce-saas-v1`。不修改业务代码与 Schema（本轮仅文档）。

状态机表格列含义：

| 列 | 含义 |
|----|------|
| 当前状态 | 转换前状态 |
| 目标状态 | 转换后状态 |
| 触发者 | Consumer / Staff / System / PaymentGateway |
| 前置条件 | 必须满足，否则拒绝 |
| 原子副作用 | 同一事务或等价原子步骤内完成的副作用 |
| 幂等键 | 重复请求用于去重的业务键 |
| 非法转换处理 | 拒绝方式（通常 409/422，并记日志） |

非法转换一律：**不改库状态、不产生半成功副作用、返回明确错误码**。

---

## 1. P1 金额规则

### 1.1 范围

P1 **不实现**：优惠券、满减、拼团、人工改价。

### 1.2 金额字段（整数「分」）

```text
goodsAmountCents
shippingAmountCents
discountAmountCents
payableAmountCents
paidAmountCents
refundedAmountCents
```

P1 计算：

```text
discountAmountCents = 0
payableAmountCents =
  goodsAmountCents + shippingAmountCents - discountAmountCents
```

### 1.3 强制规则

1. 商品单价只能由服务端根据**有效且可售**的 SKU 读取（`priceCents`）。  
2. 前端只提交 **SKU ID + 数量**（及地址等非价格字段），**不得**提交可信成交价。  
3. 服务端生成 TradeOrder 前**重新计算**全部金额。  
4. 运费由服务端按 Store 配置计算；P1 仅支持 **免运费** 或 **固定运费**（`shippingAmountCents`）。  
5. 订单必须保存快照：商品名称、SKU 规格、单价、数量、图片、行金额与订单级金额。  
6. 支付回调金额必须等于订单 **待支付金额**（通常为 `payableAmountCents - paidAmountCents` 在待支付时即 `payableAmountCents`）。  
7. 任何金额不一致 → **不得**自动标记支付成功。

---

## 2. P1 库存策略（下单预占）

### 2.1 库存字段

每个 SKU 对应 Inventory：

```text
onHandQuantity          # 在库实物数量
reservedQuantity        # 已预占未确认
availableQuantity       # 派生：onHandQuantity - reservedQuantity（可读缓存，以条件更新为准）
version                 # 乐观锁版本
```

另建 **InventoryLedger（库存流水）**，禁止只改数字不记账。

流水类型至少包括：`RESERVE` | `CONFIRM_SALE` | `RELEASE` | `RETURN_IN`。

### 2.2 预占（创建 TradeOrder）

1. 在**同一数据库事务**内，对订单涉及的每个 SKU 原子预占。  
2. 条件必须保证：`availableQuantity >= purchaseQuantity`（实现上用条件更新，例如  
   `UPDATE ... SET reservedQuantity = reservedQuantity + :q, version = version + 1  
   WHERE skuId = :id AND version = :v AND (onHandQuantity - reservedQuantity) >= :q`）。  
3. **禁止**「先 SELECT 库存再无条件 UPDATE」。  
4. 任一 SKU 预占失败 → **整笔订单创建事务回滚**。  
5. 预占幂等键建议：`reserve:{tradeOrderNo}:{skuId}` 或订单明细行 ID（创建后回填流水）。  
6. 默认**支付有效期 15 分钟**（可未来由 Store 配置覆盖）；订单记录 `payExpireAt`。

### 2.3 确认（支付成功）

- 将预占转为已售：`reservedQuantity -= q`，`onHandQuantity -= q`（或等价「预占转已售」原子操作）。  
- 幂等键：`confirm:{paymentId}` / `confirm:{tradeOrderNo}`。  
- 重复支付成功回调不得重复扣减 `onHandQuantity`。

### 2.4 释放（取消 / 超时关闭 / 支付关闭）

- `reservedQuantity -= q`，`onHandQuantity` 不变。  
- 幂等键：`release:{tradeOrderNo}`。  
- **仅在**确认支付未成功且订单进入 `CANCELLED` 后执行（见 §3 超时竞争）。

### 2.5 退货入库

- **退款默认不自动恢复库存**。  
- 仅当商家确认退货入库后：`onHandQuantity += q`，记 `RETURN_IN` 流水。  
- 幂等键：`return_in:{afterSaleId}:{skuId}`。

---

## 3. 订单超时与支付竞争

超时任务 **不得**直接释放库存。

正确流程：

1. 检查本地 TradeOrder 仍为 `PENDING_PAYMENT`。  
2. 调用微信支付 **关闭订单**（或查询后关闭）。  
3. 若微信返回**已支付** → 转入支付成功处理（`PENDING_PAYMENT → PAID` + 库存确认），**不得**取消。  
4. 仅当确认微信侧已关闭或未支付 → 本地订单 `CANCELLED` + **释放预占库存**。  
5. 支付回调与超时关闭通过 **条件更新 / version** 竞争；最终只能有一个成功终态路径。  
6. 所有重复回调对渠道返回成功 ACK，但 **不重复入账、不重复扣/放库存**。

---

## 4. 新订单编号（TradeOrder）

- 旧 CRM「按日 count+1」编号：**不修复、不复用**。  
- 数据库主键（内部 id）与 **对外 orderNo** 分离。  
- `orderNo` 使用 ULID / UUIDv7 / 雪花等**并发安全全局唯一**方案。  
- **禁止** `count + 1`。  
- DB **唯一约束**；冲突则有限次重试。  
- 订单号不得暴露每日销量或自增主键规律。

---

## 5. 商品状态机（SPU/SKU 共用状态语义）

状态：

```text
DRAFT | ON_SALE | OFF_SALE | ARCHIVED
```

| 当前状态 | 目标状态 | 触发者 | 前置条件 | 原子副作用 | 幂等键 | 非法转换处理 |
|----------|----------|--------|----------|------------|--------|--------------|
| DRAFT | ON_SALE | Staff | 必填字段完整；至少 1 个可售 SKU；有库存策略就绪 | 更新 status；记操作日志 | `spu:on_sale:{id}:{ver}` | 409，保持 DRAFT |
| DRAFT | ARCHIVED | Staff | 无进行中约束（P1：无） | 更新 status | `spu:archive:{id}` | 409 |
| ON_SALE | OFF_SALE | Staff | — | 更新 status；停止新下单可选购 | `spu:off:{id}:{ver}` | 409 |
| OFF_SALE | ON_SALE | Staff | 同 DRAFT→ON_SALE 完整性 | 更新 status | `spu:on_sale:{id}:{ver}` | 409 |
| OFF_SALE | ARCHIVED | Staff | — | 更新 status | `spu:archive:{id}` | 409 |

**禁止**：`ARCHIVED → *`（P1）；`ON_SALE → ARCHIVED` 直接归档（须先下架）。  
**禁止物理删除**已被订单引用的 SPU/SKU。

---

## 6. TradeOrder 主状态机

主状态：

```text
PENDING_PAYMENT | PAID | SHIPPED | COMPLETED | CANCELLED
```

附属字段：

```text
refundStatus: NONE | PARTIAL | FULL
afterSaleStatus: NONE | IN_PROGRESS | COMPLETED
```

主流程：

```text
PENDING_PAYMENT → PAID → SHIPPED → COMPLETED
PENDING_PAYMENT → CANCELLED
```

| 当前状态 | 目标状态 | 触发者 | 前置条件 | 原子副作用 | 幂等键 | 非法转换处理 |
|----------|----------|--------|----------|------------|--------|--------------|
| PENDING_PAYMENT | PAID | PaymentGateway/System | 存在 SUCCEEDED Payment；回调金额=应付；验签通过；条件更新 status | status=PAID；paidAt；库存 CONFIRM_SALE；创建/推进 Shipment PENDING | `order:paid:{orderNo}` | 忽略或 409；不重复确认库存 |
| PENDING_PAYMENT | CANCELLED | Consumer/System | 仍待支付；关闭微信单成功或确认未付 | status=CANCELLED；RELEASE 预占库存；Payment→CLOSED（若有） | `order:cancel:{orderNo}` | 若已 PAID 则拒绝，须走售后 |
| PAID | SHIPPED | Staff（发货权限） | 未全额退款未发货禁止场景见 Shipment；物流信息完整 | status=SHIPPED；Shipment→SHIPPED；shippedAt | `order:ship:{orderNo}` | 409 |
| SHIPPED | COMPLETED | Consumer/System | 收货确认或超时自动（默认发货后 10 天） | status=COMPLETED；Shipment→RECEIVED；completedAt | `order:complete:{orderNo}` | 409 |

规则摘要：

- **只有**可信支付结果可触发 `PENDING_PAYMENT → PAID`。  
- 商家**不能**手工把未支付订单设为已支付。  
- 已支付订单**不能**直接取消 → 必须 AfterSale。  
- 售后/退款**不得随意覆盖**主状态；用 `refundStatus` / `afterSaleStatus` 表达。  
- 前端展示可组合计算；库内状态用枚举，禁止中文字符串随意改。

---

## 7. Payment 状态机

```text
PENDING | SUCCEEDED | FAILED | CLOSED
```

| 当前状态 | 目标状态 | 触发者 | 前置条件 | 原子副作用 | 幂等键 | 非法转换处理 |
|----------|----------|--------|----------|------------|--------|--------------|
| PENDING | SUCCEEDED | PaymentGateway | 验签；商户号/AppID/订单号/金额校验通过 | payment 成功；驱动订单 PAID；记 Transaction | `pay:ok:{outTradeNo}` | 重复成功：ACK 且无二次入账 |
| PENDING | FAILED | PaymentGateway/System | 明确失败原因 | 记 Transaction；订单仍待支付可重试策略（P1：同单新 Payment 须先关闭旧单） | `pay:fail:{id}:{attempt}` | 409 |
| PENDING | CLOSED | System | 关单成功或超时关闭确认未付 | 配合订单 CANCELLED | `pay:close:{id}` | 若已成功则拒绝关闭 |

规则：

- `SUCCEEDED` **不得**回到 `PENDING`。  
- 同一 TradeOrder **同时只能有一笔**有效待支付 Payment。  
- Payment 保存 `refundedAmountCents`；退款过程由 Refund 状态机负责。

---

## 8. PaymentTransaction 状态机

```text
CREATED | PROCESSING | SUCCEEDED | FAILED
```

| 当前状态 | 目标状态 | 触发者 | 前置条件 | 原子副作用 | 幂等键 | 非法转换处理 |
|----------|----------|--------|----------|------------|--------|--------------|
| CREATED | PROCESSING | System | 即将请求微信 | 保存请求摘要（无密钥） | `tx:{idempotencyKey}` | 复用原 tx |
| PROCESSING | SUCCEEDED | Gateway/System | 响应/回调成功 | 外部交易号、结果摘要 | 同上 | 重复成功忽略副作用 |
| PROCESSING | FAILED | Gateway/System | 明确失败 | 错误摘要 | 同上 | — |

每次微信下单、查询、关闭、回调、退款请求均可追踪：外部交易号、请求幂等键、错误摘要；**不保存**敏感密钥或完整敏感报文。

---

## 9. Shipment 状态机

```text
PENDING | SHIPPED | RECEIVED
```

| 当前状态 | 目标状态 | 触发者 | 前置条件 | 原子副作用 | 幂等键 | 非法转换处理 |
|----------|----------|--------|----------|------------|--------|--------------|
| （创建） | PENDING | System | 订单刚 PAID | 创建发货单 | `ship:create:{orderNo}` | 已存在则幂等返回 |
| PENDING | SHIPPED | Staff | 物流公司+运单号；订单 PAID；非「全额退且未发货」 | 写物流信息；订单→SHIPPED | `ship:out:{orderNo}` | 409 |
| SHIPPED | RECEIVED | Consumer/System | 确认收货或自动（发货+10 天，可配置） | 订单→COMPLETED | `ship:recv:{orderNo}` | 409 |

规则：支付成功后才能创建待发货记录；已完成全额退款且未发货的订单不得发货。

---

## 10. AfterSale 状态机

类型：

```text
REFUND_ONLY
RETURN_AND_REFUND
```

状态：

```text
APPLIED | APPROVED | REJECTED | WAITING_RETURN | RETURNED
REFUNDING | COMPLETED | CANCELLED | FAILED
```

### 10.1 REFUND_ONLY（仅退款，通常未发货或无需退货）

| 当前状态 | 目标状态 | 触发者 | 前置条件 | 原子副作用 | 幂等键 | 非法转换处理 |
|----------|----------|--------|----------|------------|--------|--------------|
| （创建） | APPLIED | Consumer | 订单 PAID/SHIPPED/COMPLETED 等可售后规则；可退金额/数量汇总校验 | afterSaleStatus=IN_PROGRESS | `as:apply:{orderNo}:{reqId}` | 超额拒绝 |
| APPLIED | APPROVED | Staff | 可退校验再次通过 | — | `as:approve:{id}` | 409 |
| APPLIED | REJECTED | Staff | 填写原因 | afterSale 可结束；若无其他进行中则 afterSaleStatus 回落 | `as:reject:{id}` | 409 |
| APPLIED | CANCELLED | Consumer | 仍 APPLIED | 同上 | `as:cancel:{id}` | 409 |
| APPROVED | REFUNDING | System | 创建 Refund PENDING→PROCESSING | 关联 Refund | `as:refunding:{id}` | 409 |
| REFUNDING | COMPLETED | System | Refund=SUCCEEDED | 更新订单 refundStatus；afterSaleStatus=COMPLETED（若无并行） | `as:done:{id}` | 等待退款 |
| REFUNDING | FAILED | System | Refund=FAILED | AfterSale=FAILED；可人工重试退款 | `as:fail:{id}` | — |

未发货全额仅退款成功后：**不得发货**；库存按 §2.4/取消逻辑已在未支付场景释放；**已支付未发货退款成功**时释放/回滚已售库存的规则：P1 对「未发货仅退款」在退款成功事务内执行 **CONFIRM 逆向**：`onHandQuantity`/`已售`回滚为可用（记流水 `RELEASE_SALE` 或等价），**不**走退货入库。  
（与「退货入库才加 onHand」区分：未发货无物理退货。）

### 10.2 RETURN_AND_REFUND（退货退款）

| 当前状态 | 目标状态 | 触发者 | 前置条件 | 原子副作用 | 幂等键 | 非法转换处理 |
|----------|----------|--------|----------|------------|--------|--------------|
| （创建） | APPLIED | Consumer | 订单已发货或可退货规则；可退校验 | afterSaleStatus=IN_PROGRESS | `as:apply:{orderNo}:{reqId}` | 超额拒绝 |
| APPLIED | APPROVED | Staff | — | → 自动进入 WAITING_RETURN 或显式两步 | `as:approve:{id}` | 409 |
| APPROVED | WAITING_RETURN | System/Staff | 类型=RETURN_AND_REFUND | 等待买家寄回 | `as:wait_ret:{id}` | 409 |
| APPLIED | REJECTED | Staff | — | 结束 | `as:reject:{id}` | 409 |
| WAITING_RETURN | RETURNED | Staff | 商家确认收到退货 | **可**触发 RETURN_IN 增加 onHand（确认入库） | `as:returned:{id}` | 409 |
| RETURNED | REFUNDING | System | 入库完成 | 创建/推进 Refund | `as:refunding:{id}` | 409 |
| REFUNDING | COMPLETED | System | Refund SUCCEEDED | 更新 refundStatus | `as:done:{id}` | — |
| REFUNDING | FAILED | System | Refund FAILED | AfterSale FAILED | `as:fail:{id}` | — |
| * | CANCELLED | Consumer | 仅 APPLIED/WAITING_RETURN 且未退款 | 无入库则无库存加回 | `as:cancel:{id}` | 已退款禁止 |

公共规则：

- 退款不得超过订单实际可退金额；多售后单汇总校验数量与金额。  
- **退货入库必须商家确认**；退款成功**不自动**加库存（退货路径）。  
- AfterSale 与 Refund **分表关联**，不混为一张表。

---

## 11. Refund 状态机

```text
PENDING | PROCESSING | SUCCEEDED | FAILED
```

| 当前状态 | 目标状态 | 触发者 | 前置条件 | 原子副作用 | 幂等键 | 非法转换处理 |
|----------|----------|--------|----------|------------|--------|--------------|
| （创建） | PENDING | System | AfterSale 已批准且进入退款 | 唯一退款单号 | `refund:create:{refundNo}` | 幂等返回 |
| PENDING | PROCESSING | System | 调用微信退款 | 记 Transaction | `refund:proc:{refundNo}` | — |
| PROCESSING | SUCCEEDED | Gateway | 退款成功回调/查询 | 累加 Payment.refundedAmountCents；更新 TradeOrder.refundStatus PARTIAL/FULL | `refund:ok:{refundNo}` | 重复成功无二次累加 |
| PROCESSING | FAILED | Gateway | 明确失败 | 错误摘要；AfterSale 可 FAILED | `refund:fail:{refundNo}` | — |
| FAILED | PROCESSING | Staff/System | **明确安全重试**；未成功累加 | 新尝试号或同键重试策略 | `refund:retry:{refundNo}:{n}` | 已 SUCCEEDED 禁止 |

规则：失败不得伪装成功；部分退款→`PARTIAL`；累计达实付→`FULL`。

---

## 12. Subscription 状态机

目标状态：

```text
TRIALING | ACTIVE | PAST_DUE | EXPIRED | CANCELLED
```

| 当前状态 | 目标状态 | 触发者 | 前置条件 | 原子副作用 | 幂等键 | 非法转换处理 |
|----------|----------|--------|----------|------------|--------|--------------|
| （开通） | TRIALING | System/Platform | 赠送试用 | startedAt/trialEnd | `sub:trial:{tenantId}` | 已有有效订阅则拒绝或续期策略 |
| （开通） | ACTIVE | System | 付费开通成功 | expiredAt 按周期 | `sub:active:{tenantId}:{period}` | — |
| TRIALING | ACTIVE | System | 试用期内付费成功 | 延长/设定 expiredAt | 同上 | — |
| TRIALING | EXPIRED | System | 试用结束未付费 | 限制权益 | `sub:expire:{id}` | — |
| TRIALING | CANCELLED | Staff/Platform | 主动取消试用 | — | `sub:cancel:{id}` | — |
| ACTIVE | PAST_DUE | System | 到期未续费进入宽限期（P1 建议 3 天，可配置） | 可降级只读/限制下单（产品可配） | `sub:pastdue:{id}` | — |
| ACTIVE | CANCELLED | Staff/Platform | 主动取消；当期可用至周期末（P1：立即失权或期末失权需配置，默认期末） | — | `sub:cancel:{id}` | — |
| PAST_DUE | ACTIVE | System | 宽限期内续费成功 | 恢复权益 | `sub:reactivate:{id}` | — |
| PAST_DUE | EXPIRED | System | 宽限期结束仍未付 | 停用商城经营权益 | `sub:expire:{id}` | — |
| EXPIRED | ACTIVE | System | 重新订阅支付成功 | 新周期 | `sub:renew:{id}:{period}` | — |
| CANCELLED | ACTIVE | System | 重新开通 | 新订阅记录或复活策略 | `sub:reopen:{id}` | — |

### 12.1 现有枚举迁移

现网 Prisma：`ACTIVE | EXPIRED | CANCELLED`。

| 现网 | 目标 | 说明 |
|------|------|------|
| ACTIVE | ACTIVE 或 TRIALING | Seed/人工开通若为试用则标 TRIALING，否则 ACTIVE |
| EXPIRED | EXPIRED | 直接映射 |
| CANCELLED | CANCELLED | 直接映射 |
| （无） | PAST_DUE | 新状态；迁移时不存在该值 |

迁移时扩展枚举，写 migration 将旧三值保留映射；新开通走新状态机。

---

## 13. 文档索引

- 金额/库存/编号/竞争：本文 §1–§4  
- 八类状态机：本文 §5–§12  
- 领域实体字段应对齐 `02-domain-model-and-migration.md`（Task 0.3 已同步修订）  
- Phase 0 任务以 `03-implementation-roadmap.md` 修订版为准  

---

*本文件仅文档。未修改业务代码、Schema、依赖或 Git 历史。*
