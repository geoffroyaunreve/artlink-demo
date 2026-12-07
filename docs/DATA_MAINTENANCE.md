# 驻留数据维护手册

这份手册供产品负责人维护驻留目录。公开数据的唯一来源是 Supabase 数据库；编辑文件、采集候选和发布草稿都不会被页面直接读取。

## 两档展示与自动整理

- **来源收录**：来自已接入的来源，经过基本格式、类型、截止、去重和归属检查。展示来源和采集日期；尚未核对的费用、资格等显示“待核实”，缺少中文时回退英文信息，不伪造中文翻译或官网核实日期。
- **官网已核实**：关键事实有官方依据，记录实际核实日期。来源收录不能因采集成功自动升级为这一档。

核实等级和翻译完整度分别处理。官网事实已经确认但中文尚未整理时，也可以回退英文，不要求为了升级核实等级而重新抄写或翻译全部字段。

本地先预览自动整理结果，再保存草稿或按已批准的来源级规则发布：

```bash
# 从已有本地候选预览，不写数据库。
pnpm catalog:sync -- --from-inbox --dry-run

# 采集两个入口、整理并保存本地草稿，不发布。
pnpm catalog:sync -- --local

# 按来源收录口径自动发布通过检查的条目。
pnpm catalog:sync -- --local --publish-source-listed

# 已有候选时，可跳过网络重采；常用于失败恢复。
pnpm catalog:sync -- --local --from-inbox --publish-source-listed
```

生产的两档结构迁移已于 2026-12-06 经批准应用。已授权来源与规则范围内的生产运行，使用 `--production --project-ref wamdlqdxfvmgmnikbowc` 代替 `--local`；不要求每批逐条再次批准来源级上架。明确指定生产才会加载 `.env.import.local`，不要为了查看本地预览而运行生产命令。新的结构、权限变更或超出既定规则的操作仍需先说明范围。

相同来源与整理规则没有变化时，不再生成新草稿。程序不会覆盖已有编辑草稿；自动发布会在数据库同一事务内比对整份草稿，草稿被人工修改就暂缓。归档记录不会自动恢复，官网已核实记录不会被来源导入降级。

2026-12-07 新增来源先在本地验收：`artist_communities`、`transartists`、`nyfa`。随后扩大到下述来源；四条生产允许列表迁移已获批准并应用，远程历史九条。之后已完成首次生产采集、草稿复核和 190 条来源级发布，候选总数 685；完整结果及仍需暂缓的情况见 [生产采集验收](data-reviews/2026-12-07-production-source-expansion.md)。TransArtists 需要本机普通 Google Chrome；NYFA 当前访问受阻，不能将其视为已正常采集。各来源的覆盖范围和失败结果见 [采集说明](COLLECTION.md)。

同日继续扩大到 Res Artis、ArtConnect、ArtRabbit、Artquest、AIR_J、China Residencies、Creative West / CaFÉ、Residency Unlimited、e-flux、ASEF culture360，并补充 ACA 滚动征集入口。命令名称与哪些项目会暂缓见 [来源清单](COLLECTION_SOURCES.md)。Creative West、e-flux、culture360 也使用现有本机 Chrome，公开页面可读不代表已经官网核实。长期目录、明确 PAST、SAMPLE、申请尚未开始、截止冲突或详情未读取的记录不会自动上架。

遇到“部分成功”或非零退出码，先看摘要中的失败来源/链接，不要删除成功候选或重置数据库。只重跑受影响的 `--source ... --local`；相同内容会去重。若仍返回 403，保留候选并等待合法可用入口，不需要反复重跑、开通 AI 或购买抓取服务。疑似跨来源重复、未知机构归属、缺少日期或目的国的条目仍会暂缓，不代表项目被判定关闭。

已知的来源错误或项目对应关系保存在 `data/collection/on-the-move.json`，属于有依据的例外，不要求产品负责人逐条标注整篇正文。当前尚未自动阅读任意官网、理解所有资格条款或生成完整中文翻译，疑难项仍需辅助核对。云端定时任务尚未启用。

## 工作流程

下面是维护“官网已核实”编辑内容的流程；来源收录走上面的自动整理路径。两者都先保存草稿，再经过明确发布操作：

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

## 官网已核实的标准

- 只使用机构官网、官方征集页或官方申请页作为事实来源。
- `sourceUrl` 指向实际支持这条记录的官方页面，`sourceCheckedAt` 写实际复核日期。
- 截止日期的 `rawText` 原样保留官方措辞。
- 官方给出日期、时间和时区时使用 `exact_timestamp`。
- 只给日期时使用 `date_only`；信息本身有歧义时使用 `ambiguous`。不要自行添加“23:59”。
- 官网已核实记录中的 `unknown` 表示未确认或官方未说明；来源收录中的未知字段只是尚未完成核对，不能宣称官方没有提供。两者都不能用猜测补全费用、资助或申请资格。
- Gate 1 上线验收要求十条机会都在上线前 7 个日历日内复核。这个 7 天窗口只是当前上线质量标准，不是永久的系统规则。检查命令为 `pnpm catalog:launch-check`。

## 首页地球位置

地球只展示仍开放的“官网已核实”机会；“来源收录”即使有坐标也不进入地球，仍按原有两档口径在目录中展示。标记不要求场地的精确 GPS：官方资料能确认驻留对应的城市或城镇、城市中心坐标有可靠依据即可。两项依据均需保留；地图资料本身不能证明项目位于该城市。

`residencyPrograms` 可选填 `mapLocation`，格式为 `{ "latitude": 1.3, "longitude": 103.8, "sourceUrl": "https://..." }`。先在项目官方页面核实驻留城市，再用可信地图资料核对**城市中心**坐标并保留坐标来源 URL。地图标记只表示城市，不是工作室、住所或精确地址；跨城市或尚未确定地点的项目不要猜测坐标。

省略 `mapLocation` 表示保留已发布项目的现有坐标；明确填写 `"mapLocation": null` 才会在下一次**明确发布**时清除坐标。保存草稿不会改变公开地图。修改坐标时也要重新检查官方征集是否仍开放；不能仅因查过地图就更新机会的 `sourceCheckedAt` 或 `verifiedAt`。

地球底图取自 Natural Earth 1:110m 公共领域陆地数据，经 world-atlas 转换为项目内置 SVG；运行时不会请求第三方地图或官网图片。

## 草稿与发布

`pnpm catalog:stage` 只把通过格式验证的数据写入 `catalog_import_drafts`。公开页面不会读取这个表。

`pnpm catalog:publish -- --slug ...` 会把一条有合法展示等级、已批准的草稿原子地写入 `organizations → residency_programs → opportunities`。发布成功后，该草稿会从草稿区删除。来源级自动发布使用独立受限入口，只接受本次整理产生的完全相同的来源级草稿。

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
