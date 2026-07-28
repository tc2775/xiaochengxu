# 88bi8 商家助手（微信小程序）

基于 uni-app + Vue3 + TypeScript 的移动 CRM 客户端。

## 环境变量

| 变量 | 说明 |
|------|------|
| `VITE_API_BASE_URL` | 后端 API 根路径（含 `/api`） |

- 开发：见 `.env.development`（可为 `http://localhost:3000/api`）
- 生产：复制 `.env.production.example` → `.env.production`，填入 `https://YOUR_API_HOST/api`

## 运行

```bash
cd miniapp
npm install
npm run dev:mp-weixin
```

用微信开发者工具打开目录：

`miniapp/dist/dev/mp-weixin`

开发设置：

- 本地调试可临时勾选「不校验合法域名」（**不可作为生产方案**）
- 后端需启动：`server` 监听 `http://localhost:3000`

## 生产（微信正式版）

- API 必须使用 **HTTPS**
- 将 API 域名加入微信公众平台 → 开发管理 → 开发设置 → **request 合法域名**
- 正式环境禁止 `localhost` / `127.0.0.1` / 内网 IP
- 不要关闭合法域名校验作为上线方案

## 登录说明

- **微信一键登录**：调用 `wx.login` → `POST /api/auth/wechat-login`
- 未配置 `WECHAT_APPID/SECRET` 时，开发模式绑定 `sales` 账号
- 也可使用管理员分配的账号密码登录

## 页面

| 页面 | 路径 |
|------|------|
| 工作台 | pages/index/index |
| 登录 | pages/login/login |
| 客户列表 | pages/customer/list |
| 客户详情 | pages/customer/detail |
| 订单列表 | pages/order/list |
| 个人中心 | pages/profile/profile |
