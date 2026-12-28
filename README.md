# Residency Lab 驻留实验室

面向中国青年艺术家的驻留机会匹配与申请管理应用。项目使用 Next.js App Router、TypeScript、Tailwind CSS 和 Supabase PostgreSQL。生产运行时按完整 Next.js 应用部署，不再使用静态导出。

## 产品定位

Residency Lab 驻留实验室帮助青年艺术家、艺术学生和新兴创作者发现、理解、筛选并申请适合自己的国内外艺术驻留项目。当前版本专注于申请者一端的驻留发现、匹配、材料准备和进度管理。

核心能力：

- 驻留机会筛选与匹配评分
- 成本透明：申请费、项目费、住宿、工作室、补贴、交通、签证和保险
- 材料助手：Portfolio、Artist Statement、CV、Project Proposal 等
- 申请清单和进度追踪

## 本地运行

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

打开 [http://localhost:3000](http://localhost:3000) 预览。

真实驻留目录和账号功能共用 `.env.local` 中的两项配置：

```text
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
```

## 个人主页

中英文入口为 `/profile` 和 `/en/profile`。邮箱注册、登录、找回密码、修改密码与双邮箱确认换绑使用 Supabase Auth。注销前需勾选确认并输入密码，数据库仅接受两分钟内创建的本人密码会话。注销会删除账号以及下列按账号隔离的数据。

- `profiles` 只保存昵称和可选头像。JPG、PNG、WebP 原图上限为 5 MB，在浏览器居中裁剪为 256 × 256 的 JPEG 后保存，删除头像即恢复几何图案。
- `saved_opportunities` 保存收藏、私密备注、分组与提醒。每项最多属于一个自定义分组，未分组或删除分组时归入默认分组。取消收藏会同时移除该项目的备注和站内提醒。自定义分组名称保存在 `favorite_groups`。
- `residency_preferences` 保存筛选偏好，用户主动应用时目录才读取。申请费上限包括免费项目，仅比较同币种、已知金额的申请费，不折算汇率或项目费。
- `/profile#reminders` 在截止前 3、7 或 14 天提示，收藏页也会提示进入提醒期的项目。有确切时刻时按原时刻倒推，只有日期时在相应日期的北京时间上午 9 点提醒。已截止、下架或没有明确日期的项目无法新建提醒。
- 日历下载是一次性的 `.ics` 文件，含项目链接和提醒时刻的显示通知，不含私人备注。已进入提醒期时，可添加 10 分钟后的日程，距截止不足 10 分钟时不再导出。用户需要在系统日历中导入并启用通知。变更或取消后，已导入的日程需手动移除或替换。

### 本地验证和发布

- 本地联调用 `pnpm exec supabase status` 所列的 API URL 和 Publishable key。默认配置注册后直接登录，邮件进入本地 Mailpit。测试使用有明确截止日期、免费及付费申请的本地项目目录，会创建测试账号。
- 默认端口下运行 `PROFILE_E2E=1 pnpm test:e2e e2e/profile.spec.ts e2e/residency-preferences.spec.ts e2e/account-settings.spec.ts`。使用自定义端口时设置 `PLAYWRIGHT_BASE_URL`、`PROFILE_API_PORT` 和 `PROFILE_MAIL_PORT`，并确保 Auth 回跳白名单包含测试站点的两个个人主页。
- 发布时按下方数据库流程重新做 dry-run，依次审阅和应用 `20261227125734_add_profiles_and_saved_opportunities.sql` 与 `20261227175845_profile_tools.sql`。第二项会删除前一项中的城市、创作方向、申请语言及个人简介列，若环境里已有这些资料，先确认数据保留安排。
- 在 Supabase Auth 中启用邮箱登录和更换邮箱双重确认，设置本站 Site URL，将正式域名下的两个个人主页完整地址加入 Redirect URLs。上线前验证注册、重置密码及换绑邮件送达和回跳。

## 数据库开发

本地数据库由 Supabase CLI 管理，需要 Docker Desktop 或 Podman：

```bash
pnpm db:start
pnpm db:reset
pnpm test:db
pnpm db:types
```

所有 schema 变更必须先添加到 `supabase/migrations/`。部署生产迁移前必须先运行：

```bash
pnpm db:push:dry-run
```

驻留机会的核实、草稿、发布、归档和故障恢复流程见 [`docs/DATA_MAINTENANCE.md`](docs/DATA_MAINTENANCE.md)。
当前架构、非 AI 自动采集目标及暂缓的 AI 辅助采集方向见 [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)。
多来源采集命令、生产私有收件区与分类边界见 [`docs/COLLECTION.md`](docs/COLLECTION.md)，实际覆盖与访问限制见 [`docs/COLLECTION_SOURCES.md`](docs/COLLECTION_SOURCES.md)。

## 驻留指南

在 `content/guide/` 新增一份中英文内容文件，网站会自动生成条目和详情页。模板、上传及预览步骤见[驻留指南发布说明](docs/GUIDE_PUBLISHING.md)。

## 构建检查

```bash
pnpm lint
pnpm typecheck
pnpm test:unit
pnpm build
```

`pnpm build` 验证完整 Next.js 生产应用，不再生成 `out/` 静态站点。

## 生产部署

- 公开站点：[Residency Lab](https://residencylab-eta.vercel.app)。首版于 2026-12-25（北京时间）发布，使用 Vercel 的原生 Next.js 运行时。
- Build command：`pnpm build`。
- 生产应用运行时只配置 Supabase publishable key；导入使用的 secret key 不得配置进客户端或提交到 Git。
- 首版通过 Vercel CLI 从验收后的工作区快照部署。后续改动通过 GitHub 开发分支发起合并请求，先查看 Vercel 预览并通过仓库检查，再合入 `main` 发布。生产和预览构建均需要公开目录的 Supabase 配置。
- 现有 Cloudflare Pages 承载旧版静态站点。切换发布流程时，在 Cloudflare 项目设置中暂停旧站从 `main` 自动构建，以保留现有部署。
- 云端数据采集单独通过 GitHub Actions 运行，切换步骤见 [采集说明](docs/COLLECTION.md#github-actions-云端切换)。

Gate 1 会把公开驻留目录切换到 Supabase。尚未迁移的匹配结果、申请清单和材料建议仍来自 `src/data/mockData.ts`，不得视为生产数据。
站内当前可见的项目封面为代码生成的 Residency Lab 编辑式平面视觉，不是项目或机构的官方图片。
