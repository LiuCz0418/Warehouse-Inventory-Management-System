# 仓库库存管理系统

面向本科毕设演示的本地化仓库系统，前后端分离，支持 MySQL 持久化账号/权限/商品数据。

## 1. 你需要先准备什么

- `Node.js 18+`（推荐 `20.x`）
- `npm 9+`
- `MySQL 8.x`（或 5.7+）

检查版本：

```bash
node -v
npm -v
mysql --version
```

## 2. 默认数据库配置

项目默认使用以下配置（你当前给的就是这一套）：

- 数据库名：`warehouse`
- 用户名：`root`
- 密码：`123456`
- 地址：`127.0.0.1`
- 端口：`3306`

如果你本机不一样，可以用环境变量覆盖：

- `MYSQL_HOST`
- `MYSQL_PORT`
- `MYSQL_USER`
- `MYSQL_PASSWORD`
- `MYSQL_DATABASE`

## 3. 第一次部署

下面命令都在项目根目录 `warehouse-system/` 执行。

### Step A：安装依赖

```bash
npm install
cd server && npm install && cd ..
```

### Step B：创建数据库（只做一次）

先确保 MySQL 服务已启动，再执行：

```sql
CREATE DATABASE IF NOT EXISTS warehouse DEFAULT CHARACTER SET utf8mb4;
```

### Step C：初始化表结构 + 基础数据

```bash
cd server
npm run db:init
cd ..
```

成功后会看到类似输出：

- `products: ...`
- `stock_records: ...`
- `users: ...`
- `role_permissions: ...`

### Step D：填充更多模拟数据（推荐答辩前执行）

```bash
cd server
npm run db:seed
cd ..
```

如果想一次性生成更多数据，可临时设置变量再执行：

- Windows CMD:

```bat
cd server
set SEED_MIN_USERS=80
set SEED_MIN_PRODUCTS=220
set SEED_MIN_RECORDS=2000
npm run db:seed
```

- macOS/Linux:

```bash
cd server
SEED_MIN_USERS=80 SEED_MIN_PRODUCTS=220 SEED_MIN_RECORDS=2000 npm run db:seed
```

## 4. 启动项目（两个终端）

### 终端 1：启动后端

```bash
npm run server
```

后端默认地址：`http://localhost:3000`

### 终端 2：启动前端

```bash
npm run dev
```

前端地址：`http://localhost:5173`

## 5. 登录说明

- 账户数据已存数据库（不是前端写死）
- 默认密码：`123456`
- 常用测试账号：`admin`（管理员）
- 系统会自动生成一批 `operator001`、`operator002`... 测试账号（执行 `db:seed` 后）

## 6. 如何确认真的跑通

1. 浏览器打开 `http://localhost:5173` 能看到登录页。
2. 用 `admin / 123456` 登录成功。
3. 进入“库存管理”“权限管理”页面能正常加载数据。
4. 命令行访问 `http://localhost:3000/api/users` 能返回 JSON。

## 7. 常见问题（必看）

### Q1：`node: not found` 或 `npm` 命令无效

- 说明 Node.js 没装好，或环境变量 PATH 未生效。
- 重装 Node.js 后重开终端再试。

### Q2：后端报 `EADDRINUSE: 3000`

- 说明 3000 端口被占用。
- Windows 可执行：

```bat
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

然后重新 `npm run server`。

### Q3：后端提示 MySQL 连接失败

检查：

1. MySQL 服务是否启动。
2. `root/123456` 是否正确。
3. `warehouse` 库是否已创建。
4. 3306 端口是否被拦截。

### Q4：能打开前端但接口全报错

- 确认后端是否已启动在 `3000` 端口。
- 前端 `vite.config.js` 已将 `/api` 代理到 `http://localhost:3000`。

## 8. 生产构建（可选）

```bash
npm run build
npm run preview
```

## 9. 主要功能

- 工作台 Dashboard（统计卡片 + 趋势图）
- 库存管理（商品增删改查、快速入库）
- 出入库记录（筛选、分页）
- 库存预警（低库存提醒）
- 扫码录入（摄像头条码识别）
- 系统设置（用户管理、权限管理、参数设置）
