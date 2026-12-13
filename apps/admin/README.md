# PPanel 管理端

面板面向管理员的后台管理应用，位于前端仓库的 `apps/admin`。

## 支持的功能

- **数据看板**：用户、收入、服务器和工单等统计；查看系统版本、查看系统日志、重启系统。
- **服务器管理**：维护代理服务器，配置 Nekoproxy 连接设置并绑定节点。
- **节点管理**：一台服务器可运行多个协议实例，可创建、编辑、排序和批量删除节点。
- **分组管理**：管理节点分组。
- **订阅管理**：客户端设置、规则集、代理组、路由。
- **套餐管理**：维护套餐与套餐分组。
- **订单管理**：查看订单，调整订单状态。
- **优惠券管理**：创建、编辑、批量删除优惠券。
- **佣金管理**：审批佣金提现，可通过或驳回并填写驳回原因。
- **兑换码管理**：按批次生成兑换码。
- **营销管理**：批量邮件群发和配额活动，可预览人数、查看进度并停止任务。
- **公告管理**：发布和维护公告。
- **用户管理**：用户资料、订阅、分组、启用状态，支持批量删除。
- **工单管理**：查看工单并回复用户。
- **文档管理**：维护教程文档及其分组。
- **系统配置**：站点、注册、邀请、邮件、Telegram、服务条款、订阅、节点等配置；发送测试邮件。
- **登录控制**：启用或停用邮箱、手机号等登录方式，配置邮件和短信平台并发送测试。
- **支付配置**：配置 Stripe、AlipayF2F、AlipayPlus、EPay 等支付渠道及其手续费。
- **插件管理**：安装、启用、禁用、重载 WASM 插件。
- **广告位管理**：维护页面广告。
- **日志**：登录、注册、订单、未匹配支付、邮件、短信、订阅、重置订阅、订阅流量、服务器流量、流量明细、余额、佣金、赠送金额；支持日志清理。
- **多语言**：英语、简体中文。
- **明暗主题**切换。

## 本地开发

在仓库根目录执行：

```bash
bun install
bun run --cwd apps/admin dev
```

开发服务器运行在 <http://localhost:3001>。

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
| `bun run --cwd apps/admin dev` | 启动开发服务器 |
| `bun run --cwd apps/admin build` | 构建 |
| `bun run --cwd apps/admin lint` | Biome 代码检查 |
| `bun run --cwd apps/admin typecheck` | TypeScript 类型检查 |
| `bun run --cwd apps/admin test` | 单元测试 |
| `bun run --cwd apps/admin test:e2e` | Playwright 端到端测试 |
| `bun run --cwd apps/admin i18n:extract` / `i18n:sync` | 提取、同步多语言文案 |

## 目录结构

```
apps/admin/
├── app/           # Next.js 路由，按 /dashboard/<模块> 组织
├── public/        # 静态资源，含 assets/locales 下的多语言文案
├── src/
│   ├── layout/    # 侧边栏导航和整体布局
│   ├── sections/  # 按功能模块划分的业务组件
│   ├── stores/    # 状态管理
│   └── config/    # 国际化配置
└── tests/e2e/     # Playwright 端到端测试
```

共享的组件、请求封装和 API 服务位于 [`packages/ui`](../../packages/ui)。

## 部署

本应用可作为独立的 Next.js 站点部署，例如在 Netlify 上关联 `apps/admin` 目录并使用其中的 [netlify.toml](netlify.toml)。部署时在托管平台设置 `NEXT_PUBLIC_API_BASE_URL` 等环境变量。

### Coolify（Railpack）

使用仓库根目录的 [railpack.admin.json](../../railpack.admin.json)。由于本项目是 Bun workspace，Coolify 的 **Base Directory** 应设置为项目根目录 `/`，并将 **Build Pack** 设置为 **Railpack**。在构建时环境变量中添加 `RAILPACK_CONFIG_FILE=railpack.admin.json`，暴露端口 `3001`，再配置本节列出的 `NEXT_PUBLIC_*` 环境变量。

## 许可证

本项目采用 [GNU 许可证](../../LICENSE)。
