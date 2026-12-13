# PPanel 收银端

面板的独立充值页面，位于前端仓库的 `apps/payment-portal`。

## 支持的功能

- **登录**：使用已有的服务端账号登录。
- **人机验证**：图形验证码，或 Cloudflare Turnstile。
- **充值**：预设金额和自定义金额，展示可用支付方式及对应手续费，下单前二次确认。
- **结账**：展示跳转链接或二维码，并自动刷新订单状态。
- **充值记录**：沿用现有的订单列表接口查看。
- **公告滚动条**：显示站点通知。
- **多语言**：英语、简体中文、繁体中文（台湾、香港）、日语。
- **明暗主题**切换。

## 本地开发

在仓库根目录执行：

```bash
bun install
bun run --cwd apps/payment-portal dev
```

开发服务器运行在 <http://localhost:3002>。

## 配置

复制 [.env.example](.env.example) 为 `.env` 并按需修改：

| `NEXT_PUBLIC_API_BASE_URL` | 服务端 API 地址。本应用通过 `/api` 重写把请求转发到该地址 |
| `NEXT_PUBLIC_API_PREFIX` | 可选，加在接口路径前的前缀 |
| `NEXT_PUBLIC_PAYMENT_PORTAL_AMOUNTS` | 预设充值金额，逗号分隔，默认 `10,20,50,100` |
| `NEXT_PUBLIC_PAYMENT_PORTAL_MIN_CUSTOM_AMOUNT` | 自定义金额的下限，默认 `1` |
| `NEXT_PUBLIC_PAYMENT_PORTAL_CURRENCY` | 可选，展示用的货币单位 |
| `NEXT_PUBLIC_PAYMENT_PORTAL_NEWS` | 可选，公告内容，多条之间用竖线分隔 |
| `NEXT_PUBLIC_SENTRY_DSN` | 生产环境的 Sentry DSN，开发和测试环境不上报 |
| `NEXT_PUBLIC_SENTRY_RELEASE` | 可选，发布标识（如提交 SHA） |

## 常用命令

| 命令 | 说明 |
| --- | --- |
| `bun run --cwd apps/payment-portal dev` | 启动开发服务器 |
| `bun run --cwd apps/payment-portal build` | 构建 |
| `bun run --cwd apps/payment-portal lint` | Biome 代码检查 |
| `bun run --cwd apps/payment-portal typecheck` | TypeScript 类型检查 |
| `bun run --cwd apps/payment-portal test` | 单元测试 |
| `bun run --cwd apps/payment-portal test:e2e` | Playwright 端到端测试 |
| `bun run --cwd apps/payment-portal i18n:extract` / `i18n:sync` | 提取、同步多语言文案 |

## 目录结构

```
apps/payment-portal/
├── app/           # Next.js 路由和全局布局
├── src/
│   ├── components/  # 登录页、充值页、确认弹窗、验证码等组件
│   ├── lib/         # 登录态和金额换算
│   ├── stores/      # 状态管理
│   └── config/      # 配置与多语言资源
└── tests/e2e/     # Playwright 端到端测试
```

共享的组件、请求封装和 API 服务位于 [`packages/ui`](../../packages/ui)。

## 部署

本应用可作为独立的 Next.js 站点部署。在 Netlify 上，[netlify.toml](netlify.toml) 会从仓库根目录执行 `bun run build:payment-portal`，只构建本应用。部署时在 Netlify 上设置 `NEXT_PUBLIC_API_BASE_URL` 等环境变量。

## 许可证

本项目采用 [GNU 许可证](../../LICENSE)。
