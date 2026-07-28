# 88bi8 SaaS CRM — 生产部署说明（示例）

本文档说明 Admin + Server 通过 Nginx 反向代理，以及 Server 用 systemd 托管的推荐方式。  
**不包含**真实域名、证书路径或密钥。

示例文件：

- `deploy/nginx/88bi8-crm.conf.example`
- `deploy/systemd/88bi8-crm-server.service.example`
- `deploy/systemd/88bi8-crm-server.env.example`
- `deploy/mysql/client.cnf.example`
- `deploy/scripts/mysql-backup.sh.example`
- `deploy/scripts/mysql-restore.sh.example`
- `deploy/scripts/release-server.sh.example`
- `deploy/scripts/release-admin.sh.example`
- `deploy/scripts/build-miniapp.sh.example`

## 架构概览

```
浏览器 / 微信小程序
        │
        ▼
   Nginx (443 HTTPS)  ──►  Admin 静态文件 (root)
        │
        └── /api/*  ──►  NestJS Server (127.0.0.1:3000，systemd 托管，不直接对公网)
```

## 1. 构建 Admin

```bash
cd admin
# 配置 .env.production：VITE_API_BASE_URL=https://YOUR_ADMIN_HOST/api
# （同域反代时也可使用相对路径 /api）
npm run build
```

将 `admin/dist/` 上传到 Nginx `root` 占位目录，或使用 §8 发布脚本将 `CURRENT_LINK` 指向发布目录（示例：`/var/www/YOUR_ADMIN_CURRENT_LINK`）。

## 2. Server（systemd）

### 2.1 准备专用用户与代码

```bash
# 创建专用非 root 用户（名称示例）
sudo useradd --system --home /YOUR_APP_ROOT --shell /usr/sbin/nologin YOUR_APP_USER

# 上传 server 项目到 /YOUR_APP_ROOT/server
# 目录属主：YOUR_APP_USER
```

### 2.2 安装依赖、生成 Prisma Client、构建

在 `/YOUR_APP_ROOT/server`：

```bash
npm ci --omit=dev
npx prisma generate
npm run build
```

### 2.3 数据库迁移（单独执行，不要写进服务启动命令）

```bash
# 仅在发布流程中执行一次（或按版本执行），不要放进 ExecStart / start:prod
npx prisma migrate deploy
```

**禁止**在每次应用启动（`npm run start:prod` / systemd `ExecStart`）中执行 migrate。

### 2.4 生产环境变量文件

1. 复制 `deploy/systemd/88bi8-crm-server.env.example` → `YOUR_ENV_FILE_PATH`  
2. 替换全部占位值（数据库连接、JWT、CORS 等）  
3. 权限建议：

```bash
sudo chown YOUR_APP_USER:YOUR_APP_GROUP YOUR_ENV_FILE_PATH
sudo chmod 600 YOUR_ENV_FILE_PATH
```

文件中应包含（名称与占位，勿填真实密钥进仓库）：

| 变量 | 说明 |
|------|------|
| `DATABASE_URL` | 数据库连接（占位） |
| `JWT_SECRET` | 强随机密钥（占位） |
| `PORT` | 如 `3000` |
| `NODE_ENV` | `production` |
| `TZ` | 如 `Asia/Shanghai` |
| `CORS_ORIGIN` | 正式 Admin HTTPS 域名 |
| `TRUST_PROXY` | 单层 Nginx 时用 `1` |
| `JWT_EXPIRES_IN` | 如 `7d` |
| `JSON_BODY_LIMIT` | 如 `1mb` |
| `URLENCODED_BODY_LIMIT` | 如 `1mb` |

说明：

- **`TRUST_PROXY=1`** 仅适用于单层 Nginx；生产禁止 `TRUST_PROXY=true`
- Server **端口不直接对公网开放**；由 Nginx 反代到 **127.0.0.1:3000**
- 应用日志 / journal **不得**打印密钥、Token、密码
- `.env` / EnvironmentFile 权限建议 **600**

### 2.5 安装并启动 systemd 服务

```bash
sudo cp deploy/systemd/88bi8-crm-server.service.example /etc/systemd/system/88bi8-crm-server.service
# 编辑单元文件：替换 YOUR_APP_USER / YOUR_APP_ROOT / YOUR_ENV_FILE_PATH 等

sudo systemctl daemon-reload
sudo systemctl enable 88bi8-crm-server
sudo systemctl start 88bi8-crm-server
sudo systemctl status 88bi8-crm-server
sudo journalctl -u 88bi8-crm-server -f
```

单元要点：

- 非 root：`User=` / `Group=`
- `WorkingDirectory=/YOUR_APP_ROOT/server`
- `EnvironmentFile=/YOUR_ENV_FILE_PATH`
- `ExecStart=/usr/bin/npm run start:prod`（对应 `package.json` 的 `start:prod` → `node dist/main`）
- `Restart=on-failure`，`RestartSec=5`
- `TimeoutStartSec=30`，`TimeoutStopSec=30`
- `KillSignal=SIGTERM`（与 Nest `enableShutdownHooks` / Prisma 断开一致）
- 基础加固：`NoNewPrivileges` / `PrivateTmp` / `ProtectHome` / `ProtectSystem=full`

本仓库**不**在开发机上安装或启用该服务。

## 3. Nginx

1. 复制 `deploy/nginx/88bi8-crm.conf.example` 到服务器 Nginx 配置目录  
2. 将所有 `YOUR_*` 占位符替换为实际值  
3. 配置 TLS 证书路径  
4. `nginx -t` 通过后 reload（本仓库不安装、不启动 Nginx）

要点：

| 项 | 说明 |
|----|------|
| Admin | `root` 指向 `CURRENT_LINK` 软链接 + `index index.html` + `try_files $uri $uri/ /index.html;` |
| API | `location /api/ { proxy_pass http://127.0.0.1:3000; }` |
| 请求头 | `Host` / `X-Real-IP` / `X-Forwarded-For` / `X-Forwarded-Proto` |
| 请求体 | `client_max_body_size 1m;`（与 Server 默认 `1mb` 一致） |
| 静态缓存 | `/assets/` 与常见静态后缀 `expires` |

### HTTPS

- 使用正式证书；配置中的证书路径仅为占位  
- HTTP 80 建议 301 跳转到 HTTPS  

## 4. 健康检查

经 Nginx 访问（勿直连 Node 公网端口）：

| 用途 | 路径 |
|------|------|
| 存活 (liveness) | `GET /api/health/live` |
| 就绪 (readiness) | `GET /api/health/ready` |

## 5. 微信小程序

### 5.1 配置生产环境

```bash
cd miniapp
cp .env.production.example .env.production
# 设置 VITE_API_BASE_URL=https://YOUR_API_HOST/api
```

要求：

- 正式 API **必须 HTTPS**
- 禁止 `localhost` / `127.0.0.1` / 内网 IP
- 将 API 域名加入微信公众平台 → 开发管理 → 开发设置 → **request 合法域名**
- 正式环境**不得**关闭合法域名校验

### 5.2 构建脚本

示例：`deploy/scripts/build-miniapp.sh.example`（不调用微信上传）。

```bash
cp deploy/scripts/build-miniapp.sh.example /YOUR_SECURE_PATH/build-miniapp.sh
chmod 700 /YOUR_SECURE_PATH/build-miniapp.sh

export APP_DIR=/YOUR_APP_ROOT
export OUTPUT_DIR=/YOUR_MINIAPP_OUTPUT
/YOUR_SECURE_PATH/build-miniapp.sh
```

脚本流程：`npm ci` → `type-check` → `build:mp-weixin` → 校验 `dist/build/mp-weixin/app.json` → 扫描敏感字符串 → 复制到 `OUTPUT_DIR`。

`OUTPUT_DIR` 安全规则：非空、不是 `/`、不是 `APP_DIR`、不是用户主目录、不是 `miniapp` 源码目录；清空范围仅限该目录本身。

### 5.3 微信开发者工具发布步骤

1. 执行构建脚本（或本地等价构建）  
2. 用微信开发者工具导入 `miniapp/dist/build/mp-weixin`（或 `OUTPUT_DIR`）  
3. 检查 **AppID**（正式账号，勿用错误/测试串）  
4. 真机预览  
5. 上传体验版  
6. 提交审核，通过后发布  

### 5.4 发布前人工检查清单

- [ ] 登录（账号 / 微信）  
- [ ] Token 失效处理（401 跳转登录）  
- [ ] 客户列表和详情  
- [ ] 订单页面  
- [ ] 销售页面  
- [ ] 「我的」套餐摘要  
- [ ] 多角色权限  
- [ ] 多租户数据隔离  
- [ ] 请求失败提示  
- [ ] 隐私政策和用户协议  
- [ ] 微信 request 合法域名已配置且为 HTTPS  

## 6. MySQL 备份与恢复

示例仅作运维参考；**不要在开发机对生产库执行**。密码只放在 `client.cnf`（`chmod 600`），脚本通过 `--defaults-extra-file` 读取，**不得**把密码写进命令行参数或日志。

### 6.1 复制并配置

```bash
cp deploy/mysql/client.cnf.example /YOUR_SECURE_PATH/mysql-client.cnf
# 编辑 YOUR_DB_HOST / YOUR_DB_USER / YOUR_DB_PASSWORD
chmod 600 /YOUR_SECURE_PATH/mysql-client.cnf

cp deploy/scripts/mysql-backup.sh.example /YOUR_SECURE_PATH/mysql-backup.sh
cp deploy/scripts/mysql-restore.sh.example /YOUR_SECURE_PATH/mysql-restore.sh
chmod 700 /YOUR_SECURE_PATH/mysql-backup.sh /YOUR_SECURE_PATH/mysql-restore.sh

mkdir -p /YOUR_BACKUP_DIR
# 备份目录建议仅部署用户可访问（如 chmod 700）
```

环境变量：

| 变量 | 说明 |
|------|------|
| `MYSQL_CNF` | `client.cnf` 绝对路径 |
| `DB_NAME` | 数据库名 |
| `BACKUP_DIR` | 备份输出目录 |
| `RETENTION_DAYS` | 保留天数，默认 `7`（仅删除本项目 `88bi8-crm-*.sql.gz`） |

### 6.2 手动备份

```bash
export MYSQL_CNF=/YOUR_SECURE_PATH/mysql-client.cnf
export DB_NAME=YOUR_DB_NAME
export BACKUP_DIR=/YOUR_BACKUP_DIR
export RETENTION_DAYS=7
/YOUR_SECURE_PATH/mysql-backup.sh
```

成功时打印备份文件路径；失败返回非零退出码。备份使用 `mysqldump --single-transaction --quick`，并包含 triggers / routines / events，再 `gzip` 压缩。

### 6.3 验证备份文件

```bash
# 文件非空且可读
ls -lh /YOUR_BACKUP_DIR/88bi8-crm-*.sql.gz
gzip -t /path/to/backup.sql.gz
# 可选：查看 SQL 头（不解压整库）
gzip -dc /path/to/backup.sql.gz | head -n 40
```

### 6.4 手动恢复（危险操作）

1. **先额外再做一份当前库备份**并确认可用  
2. 将备份文件同步到本机  
3. 执行恢复（需人工输入确认短语 `RESTORE <DB_NAME>`）：

```bash
export MYSQL_CNF=/YOUR_SECURE_PATH/mysql-client.cnf
export DB_NAME=YOUR_DB_NAME
/YOUR_SECURE_PATH/mysql-restore.sh /path/to/backup.sql.gz
```

恢复脚本：

- 不自动创建或删除数据库  
- 失败返回非零退出码  
- 确认不匹配则中止  

### 6.5 异地存储

- 备份成功后应将 `.sql.gz` **复制到异地**（对象存储 / 另一机房 / 离线介质）  
- **不能**只依赖同一服务器本地磁盘备份  

## 7. Server 发布脚本（release）

示例：`deploy/scripts/release-server.sh.example`。  
由**受限部署用户**执行；脚本内不含真实路径、域名或密钥。

### 7.1 发布前

1. **先备份数据库**（见上文 MySQL 备份），并确认备份可用、已异地保存  
2. 确认待发布代码与 Prisma migrations 已就绪  

### 7.2 复制并配置

```bash
cp deploy/scripts/release-server.sh.example /YOUR_SECURE_PATH/release-server.sh
chmod 700 /YOUR_SECURE_PATH/release-server.sh

export APP_DIR=/YOUR_APP_ROOT
export SERVICE_NAME=88bi8-crm-server
export ENV_FILE=/YOUR_ENV_FILE_PATH
export HEALTH_URL=http://127.0.0.1:3000/api/health/live
export READY_URL=http://127.0.0.1:3000/api/health/ready
```

（经 Nginx 时可改用内网 HTTPS 健康检查 URL；勿把含密钥的 URL 写入仓库。）

### 7.3 发布顺序（脚本内固定）

1. 预检：`APP_DIR`、`server/package.json`、`ENV_FILE`、目录权限、`npm`/`node`/`npx`/`systemctl`/`curl`  
2. `cd "$APP_DIR/server"`  
3. `npm ci` → `npx prisma generate` → `npm run build`  
4. **`npx prisma migrate deploy`（必须成功）**  
5. 仅在迁移成功后：`sudo systemctl restart "$SERVICE_NAME"`  
6. 轮询 `HEALTH_URL`（live）与 `READY_URL`（ready），均需 HTTP 200  

迁移失败时脚本因 `set -Eeuo pipefail` **立即退出，不会重启服务**。

健康检查失败时：非零退出，并提示：

```bash
sudo systemctl status YOUR_SERVICE_NAME
sudo journalctl -u YOUR_SERVICE_NAME -n 200 --no-pager
```

脚本**不会**打印环境变量或密钥。

### 7.4 查看 systemd 日志

```bash
sudo systemctl status 88bi8-crm-server
sudo journalctl -u 88bi8-crm-server -f
```

### 7.5 手动回滚应用代码

1. 检出/还原上一版应用代码到 `APP_DIR`  
2. 在 `server` 目录重新 `npm ci`、`npx prisma generate`、`npm run build`  
3. `sudo systemctl restart 88bi8-crm-server`  
4. 确认 live / ready  

**数据库迁移回滚必须单独评估**：不能直接删除 `_prisma_migrations` 记录或盲目 `migrate resolve`；需要 DBA/开发确认是否可逆、是否需还原备份。应用代码回滚 ≠ 自动数据库回滚。

## 8. Admin 静态站点发布脚本

示例：`deploy/scripts/release-admin.sh.example`。  
由受限部署用户执行；产物通过带时间戳的发布目录 + **软链接原子切换**上线。

### 8.1 配置 `.env.production`

```bash
cd admin
cp .env.production.example .env.production
# 设置 VITE_API_BASE_URL=https://YOUR_ADMIN_HOST/api  （或同域 /api）
```

注意：

- **`VITE_API_BASE_URL` 在 `npm run build` 时写入前端产物**  
- 修改生产 API 地址后**必须重新构建并发布**，仅改 Nginx 不够  

### 8.2 发布前备份当前软链接

```bash
readlink -f /YOUR_ADMIN_CURRENT_LINK > /YOUR_SECURE_PATH/admin-current.link.bak
# 或记录：ls -l /YOUR_ADMIN_CURRENT_LINK
```

### 8.3 执行发布

```bash
cp deploy/scripts/release-admin.sh.example /YOUR_SECURE_PATH/release-admin.sh
chmod 700 /YOUR_SECURE_PATH/release-admin.sh

export APP_DIR=/YOUR_APP_ROOT
export RELEASES_DIR=/YOUR_ADMIN_RELEASES
export CURRENT_LINK=/YOUR_ADMIN_CURRENT_LINK
export ADMIN_URL=https://YOUR_ADMIN_HOST/
export KEEP_RELEASES=5

/YOUR_SECURE_PATH/release-admin.sh
```

流程：`npm ci` → `npm run build` → 校验 `dist/index.html` → 复制到 `$RELEASES_DIR/YYYYMMDD_HHMMSS` → 原子切换 `CURRENT_LINK` → 请求 `ADMIN_URL`。

构建失败时**不会**切换软链接。健康检查失败时**恢复上一软链接目标**并非零退出。

### 8.4 Nginx root 指向 CURRENT_LINK

```nginx
root /var/www/YOUR_ADMIN_CURRENT_LINK;
# try_files $uri $uri/ /index.html;
```

`YOUR_ADMIN_CURRENT_LINK` 为软链接，指向当前发布目录；切换发布时无需改 Nginx 配置（一般也不必 reload）。

### 8.5 手动回滚到旧版本

```bash
# 列出时间戳发布目录
ls -1 /YOUR_ADMIN_RELEASES

# 原子切回旧目录（名称须为 YYYYMMDD_HHMMSS）
ln -sfn /YOUR_ADMIN_RELEASES/YOUR_OLD_STAMP /YOUR_ADMIN_CURRENT_LINK.new
mv -Tf /YOUR_ADMIN_CURRENT_LINK.new /YOUR_ADMIN_CURRENT_LINK

curl -I https://YOUR_ADMIN_HOST/
```

### 8.6 旧版本保留

默认保留最近 **5** 个符合 `YYYYMMDD_HHMMSS` 命名的发布目录；**不会**删除其他名称的目录。

## 9. 安全清单（部署时）

- [ ] Nginx / systemd / 文档 / 脚本示例中无真实密钥提交到仓库  
- [ ] EnvironmentFile 与 `client.cnf` 权限为 600，属主为专用用户  
- [ ] migrate 仅在发布流程单独执行，未写入 ExecStart；发布脚本中 migrate 失败则不重启  
- [ ] CORS 与 Admin HTTPS 域名一致  
- [ ] Node 端口不对公网开放；仅 Nginx → 127.0.0.1:3000  
- [ ] `TRUST_PROXY=1`（单层 Nginx）已设置  
- [ ] 数据库备份已配置保留策略，并已同步到异地  
- [ ] 发布由受限部署用户执行，发布前已备份数据库  
- [ ] Admin 发布使用 CURRENT_LINK；发布前已记录旧软链接目标  
