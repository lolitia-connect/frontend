# PPanel 前端

面板的 Web 前端，基于 Next.js、React、TypeScript、TailwindCSS 和 HeroUI，用 Bun 和 Turborepo 管理。仓库包含三个应用和一个共享 UI 包，全部连接服务端的 API。

> 本项目基于 PPanel 修改制作。

## 应用

前端下有三个子应用，位于 `apps/` 目录：

| 应用 | 目录 | 端口 | 说明 |
| --- | --- | --- | --- |
| [用户端](apps/user/README.md) | `apps/user` | 3000 | 面向订阅用户：购买套餐、查看订阅、管理账号 |
| [管理端](apps/admin/README.md) | `apps/admin` | 3001 | 面向管理员：管理用户、节点、订单和系统配置 |
| [收银端](apps/payment-portal/README.md) | `apps/payment-portal` | 3002 | 面向用户的独立充值页面 |

## 支持的功能

各应用的详细功能见上方链接，这里列出概要。

- `packages/ui`：三个应用共用的组件、请求封装、API 服务、主题样式，以及由后端路由生成的接口类型。
- 用户端和管理端：站点配置加载失败时，启动遮罩立即显示错误。配置加载成功后，首次会话检查结束即关闭遮罩，检查失败不弹错。访客跳过会话检查。
- Sentry 错误上报与会话回放（仅生产环境）。
- 单元测试（Vitest）、端到端测试（Playwright）、无障碍检查、后端契约测试。
- 国际化：i18next 提取、同步和状态检查。

## 本地开发

```bash
git clone https://github.com/lolitia-connect/frontend.git
cd frontend

# 安装依赖
bun install

# 同时启动三个应用
bun run dev

# 或只启动其中一个
bun run --cwd apps/user dev
bun run --cwd apps/admin dev
bun run --cwd apps/payment-portal dev
```

用户端和管理端在 `.env` 中设置 `NEXT_PUBLIC_API_BASE_URL`，浏览器会直接访问该地址，因此服务端需要允许站点来源的跨域请求。收银端保留 `/api` 重写。各应用的环境变量见 [apps/user/.env.example](apps/user/.env.example)、[apps/admin/.env.example](apps/admin/.env.example)、[apps/payment-portal/.env.example](apps/payment-portal/.env.example)。

## 常用命令

| 命令 | 说明 |
| --- | --- |
| `bun run dev` | 启动全部应用的开发服务器 |
| `bun run build` | 构建全部应用 |
| `bun run build:user` / `build:admin` / `build:payment-portal` | 只构建其中一个应用 |
| `bun run lint` / `bun run check` | Biome 代码检查 |
| `bun run --cwd packages/ui typecheck` | 检查共享 UI 库及其测试的 TypeScript 类型 |
| `bun run test` | 各应用单元测试与共享测试 |
| `bun run test:e2e` | 各应用 Playwright 端到端测试 |
| `bun run test:contract` | 后端契约测试 |
| `bun run api:refresh` | 从后端路由重新生成接口类型 |
| `bun run i18n:extract` / `bun run i18n:sync` | 提取、同步多语言文案 |
| `bun run docs:dev` | 启动文档站 |

## 目录结构

```
frontend/
├── apps/
│   ├── user/            # 用户端
│   ├── admin/           # 管理端
│   └── payment-portal/  # 收银端
├── packages/
│   ├── ui/                  # 共享组件、API 服务、主题样式
│   └── typescript-config/   # 共享 TypeScript 配置
├── docs/                    # VitePress 文档站源码
├── functions/               # Cloudflare Pages 的 API 代理
├── scripts/                 # 构建与契约脚本
└── tests/                   # 跨应用的契约、代理和端到端辅助测试
```

## 部署

三个应用都可作为独立的 Next.js 站点部署，例如在 Netlify 上各自关联 `apps/<应用>` 目录下的 `netlify.toml`。文档站使用仓库根目录的 [netlify.toml](netlify.toml)。

### Coolify（Railpack）

用户端和管理端提供了独立的 Railpack 配置：[railpack.user.json](railpack.user.json) 和 [railpack.admin.json](railpack.admin.json)。两个应用共享 Bun workspace，因此在 Coolify 中需要将 **Base Directory** 设置为项目根目录，不要设置为具体的 `apps/<应用>` 目录。

为每个应用创建一个 Coolify Application，选择 **Railpack**，并设置：

| 应用 | 构建时环境变量 `RAILPACK_CONFIG_FILE` | 暴露端口 |
| --- | --- | ---: |
| 用户端 | `railpack.user.json` | `3000` |
| 管理端 | `railpack.admin.json` | `3001` |

`RAILPACK_CONFIG_FILE` 是 Railpack 的构建时变量，用于选择对应的配置文件。部署时还需要设置各应用的 `NEXT_PUBLIC_API_BASE_URL` 等环境变量，具体见 [用户端配置](apps/user/README.md#配置) 和 [管理端配置](apps/admin/README.md#配置)。

## 更多文档

- [前端开发指南](docs/zh/guide/frontend-development.md)
- [管理端使用手册](docs/zh/admin)
- 维护者参考：[同步台账](.ai/sync-diffs/README.md)、[开发 agent 指引](.ai/prompts/README.md)

## 贡献

欢迎各类贡献，可以先查看 [Issues](https://github.com/lolitia-connect/frontend/issues) 了解待处理的问题。

## 第三方资源

三个应用通过随站点发布的 [Twemoji 彩色字体](https://git.sable.moe/SableClient/twemoji) 显示 Emoji，保留原始 Unicode 文本，不替换 React 管理的 DOM 节点。[Twemoji 图形](https://github.com/jdecked/twemoji) 由 Twitter, Inc. 和其他贡献者创作，采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 许可。

## 许可证

本项目采用 [GNU 许可证](./LICENSE)。
