# 2026-12-25 首版上线验收

首版已部署到 Vercel 的 `residencylab` 项目，访客可直接访问 [正式站点](https://residencylab-eta.vercel.app)。项目使用 Next.js 预设、Node.js 24 和 `pnpm build`。正式应用只使用生产 Supabase URL 和 publishable key。

- 本地生产构建、132 项单元测试、28 项浏览器测试、类型检查与 ESLint 通过。一次开发服务器回归中的详情导航断言未通过，切换到生产构建后，该用例单独重跑及整套回归均通过。
- 首次云端构建使用默认框架预设，公开页面返回 404。设置 Next.js 预设并重新构建后，正式地址恢复正常。发布记录见 [Vercel 部署](https://vercel.com/yanjunlu733-8367/residencylab/FfbhT7HExr6uHYEPSrSPMtbrYxF4)。
- 未登录验证 8 个公开页面返回 HTTP 200。中英文目录均显示 164 条开放机会。桌面四列、手机双列、研究型筛选、详情邮箱与电话分机均通过检查。匹配页保留开发状态。
- 当前部署来自已验收的工作区快照。Vercel 项目尚未连接 GitHub，旧 Cloudflare Pages 和已有域名没有切换。云端采集调度尚未启用，现有本机任务继续负责采集。

## 公共目录复验

用 Playwright 在目标网址直接验证公开目录的搜索、中英文筛选和响应式瀑布流。测试按实际结果计数，可随项目增减重复执行：

```bash
PLAYWRIGHT_BASE_URL=https://residencylab-eta.vercel.app pnpm test:e2e e2e/opportunities.spec.ts --grep 'creative disciplines filter|current catalog can be searched|responsive masonry'
```

省略 `PLAYWRIGHT_BASE_URL` 时仍使用本地预览。检查连接超时时，记录访问网络和域名解析结果，并从另一网络复验。

2026-12-25 晚间复验时，当前网络的直接请求一度连接超时，Vercel 随后确认正式部署处于 Ready 状态。使用未登录浏览器从正式网址重新运行上述三项检查，均通过。本地预览也通过同一组检查。
