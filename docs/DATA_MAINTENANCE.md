# 驻留数据维护手册

这份手册供产品负责人维护 Gate 1 驻留目录。公开数据的唯一来源是 Supabase 数据库；`data/opportunities/gate-1.json` 是经过人工核实、等待导入或更新的编辑文件。

## 工作流程

每次变更都遵循同一条安全路径：

1. 对照机构官网核实信息。
2. 修改 JSON 文件。
3. 本地验证数据格式。
4. 保存到独立草稿区。
5. 在网站以外复核草稿。
6. 对单条机会执行明确发布。

“保存草稿”不会修改、隐藏或短暂下线已经发布的机会。发布在数据库事务内一次完成；如果失败，旧版本继续在线。

首次使用导入命令前：

```bash
cp .env.import.example .env.import.local
```

只在本机填写 Supabase 项目 URL 和 secret key。不要把 `.env.import.local` 发给他人或提交到 Git。

## 添加机会

在 `data/opportunities/gate-1.json` 中按以下层级添加内容：

```text
organizations
└── residencyPrograms
    └── opportunities
```

同一机构或长期项目已有记录时，应在现有层级下添加新的 opportunity，不要复制机构。`slug` 只能使用小写英文字母、数字和连字符，而且必须保持稳定。

先执行：

```bash
pnpm catalog:validate
pnpm catalog:stage
```

确认终端显示保存成功后，复核中英文标题、地点、费用、原始截止日期、来源链接和核实日期。最后只发布已批准的一条：

```bash
pnpm catalog:publish -- --slug opportunity-slug
```

## 更新机会

保留原 `slug`，修改 JSON 后再次执行：

```bash
pnpm catalog:validate
pnpm catalog:stage
pnpm catalog:publish -- --slug opportunity-slug
```

导入是幂等的：相同内容重复保存或发布不会创建重复记录。草稿等待批准期间，网站继续显示旧的已发布版本。

## 归档机会

机会不应再公开时执行明确归档：

```bash
pnpm catalog:archive -- --slug opportunity-slug
```

普通的重复导入和发布不会把归档记录重新上线。如确实需要恢复，先重新核实并保存草稿，再执行明确恢复：

```bash
pnpm catalog:reactivate -- --slug opportunity-slug
```

## 核实标准

- 只使用机构官网、官方征集页或官方申请页作为事实来源。
- `sourceUrl` 指向实际支持这条记录的官方页面，`sourceCheckedAt` 写实际复核日期。
- 截止日期的 `rawText` 原样保留官方措辞。
- 官方给出日期、时间和时区时使用 `exact_timestamp`。
- 只给日期时使用 `date_only`；信息本身有歧义时使用 `ambiguous`。不要自行添加“23:59”。
- `unknown` 表示官方没有说明，不能用猜测补全费用、资助或申请资格。
- Gate 1 上线验收要求十条机会都在上线前 7 个日历日内复核。这个 7 天窗口只是当前上线质量标准，不是永久的系统规则。检查命令为 `pnpm catalog:launch-check`。

## 首页地球位置

`residencyPrograms` 可选填 `mapLocation`，格式为 `{ "latitude": 1.3, "longitude": 103.8, "sourceUrl": "https://..." }`。先在项目官方页面核实驻留城市，再用可信地图资料核对**城市中心**坐标并保留坐标来源 URL。地图标记只表示城市，不是工作室、住所或精确地址；跨城市或尚未确定地点的项目不要猜测坐标。

省略 `mapLocation` 表示保留已发布项目的现有坐标；明确填写 `"mapLocation": null` 才会在下一次**明确发布**时清除坐标。保存草稿不会改变公开地图。修改坐标时也要重新检查官方征集是否仍开放；不能仅因查过地图就更新机会的 `sourceCheckedAt` 或 `verifiedAt`。

地球底图取自 Natural Earth 1:110m 公共领域陆地数据，经 world-atlas 转换为项目内置 SVG；运行时不会请求第三方地图或官网图片。

## 草稿与发布

`pnpm catalog:stage` 只把通过格式验证的数据写入 `catalog_import_drafts`。公开页面不会读取这个表。

`pnpm catalog:publish -- --slug ...` 才会把一条已核实、已批准的草稿原子地写入 `organizations → residency_programs → opportunities`。发布成功后，该草稿会从草稿区删除。

## 导入失败后的恢复

- `catalog:validate` 失败：根据错误修复 JSON，再运行同一命令；数据库没有变化。
- `catalog:stage` 失败：已发布目录没有变化。检查网络、环境变量和 JSON，修复后重复运行即可。
- `catalog:publish` 失败：整个发布事务会回滚，旧公开版本保持不变，草稿仍在。不要手工改生产表；修复原因后重新保存草稿并发布。
- 页面读不到数据：先确认 Supabase 服务状态和应用环境变量，不要用 mock 数据临时替代真实目录。

## 图片策略

Gate 1 使用项目自己的代码生成占位视觉。不要抓取、复制或热链机构官网图片；只有在来源和使用权得到明确确认后，才另行规划图片入库。图片不应阻塞核心数据发布。

## 禁止对生产执行的命令

以下操作可能清空或绕过已发布数据，绝不能对生产项目执行：

```bash
supabase db reset --linked
supabase db reset --db-url <production-database-url>
```

也不要在生产数据库手工执行 `DROP TABLE`、`TRUNCATE`、无条件 `DELETE`，或直接更新 `publication_status`。数据库结构变更只能通过 `supabase/migrations/` 中的版本化迁移，经 dry run 和审核后应用。
