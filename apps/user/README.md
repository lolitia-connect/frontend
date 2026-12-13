# PPanel 用户端

面板面向订阅用户的应用，位于前端仓库的 `apps/user`。

## 支持的功能

- **首页**：落地页、产品展示和全球节点分布图；可通过环境变量关闭落地页，访问首页时直接跳转登录页。
- **登录与注册**：邮箱、手机号两种方式；支持 Apple、Facebook、GitHub、Google、Telegram 第三方登录；集成 Cloudflare Turnstile 人机验证。
- **购买与支付**：购买页展示套餐，支持下单、查看订单列表与订单详情、续费和支付；支付完成后回到订单页确认结果。
- **仪表盘**：订阅概览、流量使用统计、设备在线统计。
- **订阅**：查看订阅链接，通过二维码导入客户端。
- **节点**：查看可用节点列表。
- **钱包**：余额记录、佣金与提现记录、兑换码。
- **工单**：提交工单并跟进回复。
- **公告与教程**：查看公告和教程文档。
- **个人资料**：修改密码、通知设置、绑定或解绑第三方账号与 Telegram、注销账号。
- **多语言**：英语、简体中文、繁体中文（台湾、香港）、日语，以及「偽中国語」和纯 emoji 两种趣味语言。语言选择保存在浏览器中，也可以跟随系统。
- **明暗主题**切换。

## 本地开发

在仓库根目录执行：

```bash
bun install
bun run --cwd apps/user dev
```

开发服务器运行在 <http://localhost:3000>。

## 配置

复制 [.env.example](.env.example) 为 `.env` 并按需修改：

| `NEXT_PUBLIC_API_BASE_URL` | 服务端 API 地址。浏览器直接访问该地址，服务端需允许本站跨域请求 |
| `NEXT_PUBLIC_API_PREFIX` | 可选，加在 `/v1`、`/v2` 前的路径前缀（如 `/api`） |
| `NEXT_PUBLIC_CDN_URL` | 静态资源 CDN 地址 |
| `NEXT_PUBLIC_TUTORIAL_DOCUMENT` | 是否启用教程文档功能 |
| `NEXT_PUBLIC_SENTRY_DSN` | 生产环境的 Sentry DSN，开发和测试环境不上报 |
| `NEXT_PUBLIC_SENTRY_RELEASE` | 可选，发布标识（如提交 SHA） |

## 常用命令

| 命令 | 说明 |
| --- | --- |
| `bun run --cwd apps/user dev` | 启动开发服务器 |
| `bun run --cwd apps/user build` | 构建 |
| `bun run --cwd apps/user lint` | Biome 代码检查 |
| `bun run --cwd apps/user typecheck` | TypeScript 类型检查 |
| `bun run --cwd apps/user test` | 单元测试 |
| `bun run --cwd apps/user test:e2e` | Playwright 端到端测试 |
| `bun run --cwd apps/user i18n:extract` / `i18n:sync` | 提取、同步多语言文案 |

## 目录结构

```
apps/user/
├── app/           # Next.js 路由：auth、oauth、bind、payment、purchasing 及用户中心各页面
├── public/        # 静态资源，含 assets/locales 下的多语言文案
├── src/
│   ├── sections/  # 按页面划分的业务组件
│   ├── stores/    # 状态管理
│   └── config/    # 国际化配置
└── tests/e2e/     # Playwright 端到端测试
```

共享的组件、请求封装和 API 服务位于 [`packages/ui`](../../packages/ui)。

## 部署

本应用可作为独立的 Next.js 站点部署，例如在 Netlify 上关联 `apps/user` 目录并使用其中的 [netlify.toml](netlify.toml)。部署时在托管平台设置 `NEXT_PUBLIC_API_BASE_URL` 等环境变量。

### Coolify（Railpack）

使用仓库根目录的 [railpack.user.json](../../railpack.user.json)。由于本项目是 Bun workspace，Coolify 的 **Base Directory** 应设置为项目根目录 `/`，并将 **Build Pack** 设置为 **Railpack**。在构建时环境变量中添加 `RAILPACK_CONFIG_FILE=railpack.user.json`，暴露端口 `3000`，再配置本节列出的 `NEXT_PUBLIC_*` 环境变量。

## 许可证

本项目采用 [GNU 许可证](../../LICENSE)。
