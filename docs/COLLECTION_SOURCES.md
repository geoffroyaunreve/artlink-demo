# 驻留来源清单与覆盖口径

这是可维护的来源登记表，不是全球网站排名。目标是汇总多个来源，获得更广的**去重后、当前可申请机会**覆盖，而不是把各平台的数字相加。

## 应覆盖的平台

| 平台 | 提供什么 | 采集入口 / 名称 | 当前边界 |
| --- | --- | --- | --- |
| [Res Artis](https://resartis.org/open-calls/) | 国际驻留网络及会员征集 | `res_artis` | 公开 HTML 本次提供 300 条索引，而页面元数据报告 310；保留覆盖不完整标记，不声称全站已收齐 |
| [TransArtists](https://www.transartists.org/en/residencies) | 国际长期驻留目录及当前征集 | `transartists` | 目前采集 Open Calls 最近最多 3 页，实测后续分页受 403 限制；尚未采集整个长期目录 |
| [Artist Communities Alliance](https://artistcommunities.org/directory) | 机构、长期项目、固定与滚动征集 | `artist_communities` / `artist_communities_ongoing` | 两个征集入口共用规范 URL 身份；滚动申请没有固定截止时暂缓发布；排除明确 SAMPLE 示例 |
| [On the Move](https://on-the-move.org/news) | 文化流动、资助及驻留征集 | `on_the_move_rss` / `on_the_move_directory` | 两个入口属于同一家平台；个人流动资助、机构招募不能直接当作艺术家驻留 |
| [ArtConnect](https://www.artconnect.com/opportunities/residencies) | 艺术机会及驻留分类 | `artconnect` | 只读取公开驻留分类与可见字段；不读取被会员权限遮挡的信息，不点击申请按钮绕过权限 |
| [ArtRabbit](https://www.artrabbit.com/artist-opportunities) | 艺术家及策展人驻留、展览等 | `artrabbit` | 只选择明确的 Artist/Curator in Residence 类别；Locations 标签可能是申请人覆盖范围，不自动写成目的国 |
| [Artquest](https://artquest.org.uk/opportunities/) | 经编辑筛选的艺术机会 | `artquest` | 列表及普通分页可读，部分详情 403；公开列表线索可保留，但明确标为详情未读取并暂缓发布 |
| [NYFA](https://www.nyfa.org/opportunities/) | 艺术机会，包含 Residency/Artist Colony | `nyfa` | 接口已登记，之前真实读取仍为 403；详情契约未通过实时验证，不能生成发布草稿 |
| [Creative West / CaFÉ](https://opportunities.wearecreativewest.org/search?sort=deadline_asc&opportunity_type=RESIDENCY) | 申请平台的驻留项目 | `creative_west` | 旧 CaFÉ 目录转到新门户；驻留结果仍包含已过期条目，明确 Deadline passed 的排除发布。只读取公开信息，不登录或提交申请 |
| [ASEF culture360](https://culture360.asef.org/opportunities/?category=Residencies&only_active=on) | 亚欧文化交流与驻留征集 | `culture360` | 只用 Active + Residencies 筛选，不能把历史分类总数当作开放项目数；国家标签保留原义，未确认为目的地时不猜测 |
| [e-flux](https://www.e-flux.com/announcements/) | 艺术机构、艺术中心及美术馆公告 | `e_flux` | 当前读取公开公告首页。公告、展览预告及入选名单不是自动可申请的驻留；不声称已抓取全站历史或存在可用 RSS |
| [AIR_J](https://air-j.info/en/about/) | 日本及相关交流驻留资料与征集 | `air_j` | 读取 Open Calls 及普通分页；区分申请时间与驻留时间；机构所在地不自动等同于所有项目目的地 |
| [China Residencies](https://www.chinaresidencies.org/residencies/) | 中国相关驻留项目与机构资料 | `china_residencies` | 此入口是长期资料目录，部分描述较旧；只保存为 `program_profile`，不能因有机构资料就宣称当前开放 |
| [Residency Unlimited](https://residencyunlimited.org/open-calls/) | RU 自身征集及公开历史资料 | `residency_unlimited` | 当前 Open Calls 页含明确 PAST 的往届项目；保留线索但排除发布。旧 opportunities 路径目前是 E-Blast 归档，不当作实时全球目录 |

14 家平台对应 16 个命令入口；这不表示 16 个独立事实来源，也不表示每个入口本次都返回开放项目。各次真实数量和访问失败以运行记录为准。

TransArtists 的官方介绍提到 1700 多个驻留项目，这是长期数据库规模，不是同时开放的征集数。我们分别统计：来源覆盖数、私有线索数、长期项目资料数、去重后的开放机会数、官网已核实数、可定位数，不能混算。

## 从来源到网页

1. **采集**：固定解析器自动读取明确字段，保留发现链接、原文链接、可见截止原文、来源标签、正文证据与内容指纹。访问受限时不绕过验证码、登录或付费限制。
2. **整理与分类**：国家和地区、创作门类、项目类型、申请窗口等按可追溯字段规范化。标题规则只生成有依据的建议；不会把视觉艺术细化成未明确提供的绘画类别，也不会把费用提及解读为免费。
3. **去重与质量检查**：原文 URL 保证重复采集不增行；申请链接、标题和截止日期协助识别跨来源重复。疑似同一项目、不同截止日期、未知机构归属或跨平台同名机构的重复建档等先暂缓，不猜测合并。
4. **草稿**：通过规则的来源级条目生成原有导入草稿，保留 `organizations → residency_programs → opportunities`。未知费用、资格和中文内容继续按既有来源级口径处理，不伪造翻译或官网核实日期。
5. **发布**：仍经明确发布操作，调用既有原子发布函数。采集或保存草稿不影响正在公开展示的版本。普通导入不恢复归档，不降级官网已核实记录。
6. **公开展示**：网站只读取正式机会服务。来源收录与官网已核实维持两档；地球继续只显示官网已核实、开放且城市有可靠依据的记录。

## 哪些情况才需要人处理

明确的来源字段由程序整理，不需要产品负责人逐条给文章贴标签。人工集中处理：

- 疑似同一征集但日期、机构或届次冲突；
- 主办方、目的国、资格或申请入口无法确认；
- 只有 HTTP 链接时，实际核对 HTTPS 入口后再使用受控修正，不自动改写协议；
- 将来源收录升级为官网已核实时，检查官方关键事实和实际核实日期；
- 新的生产结构迁移审批。已批准规则内的来源级更新无需重新设计或逐篇批准分类规则。

费用、住宿、国际申请资格、地理位置与截止时间的未知值是明确的数据状态，不是待填的猜测。来源抓取失败不表示项目已经结束，也不会自动删除、归档或清空目录。

## 运行与权限

采集继续作为同一仓库中的操作者命令运行。普通 HTTP 和已有 Playwright/本机 Chrome 均已使用；浏览器会话临时、未登录，只允许该来源及公开页面渲染所必需的已知域名。没有新付费服务、AI API、常驻 worker 或云端定时任务。

示例：

```bash
pnpm catalog:collect -- --source res_artis --local
pnpm catalog:collect -- --source artconnect --local
pnpm catalog:collect -- --source creative_west --local
pnpm catalog:collect -- --source culture360 --local
pnpm catalog:sync -- --from-inbox --dry-run
```

每个 HTTP/浏览器读取之间有最短间隔；429 或授权限制会停止该来源，连续详情失败也会中止后续读取并明确报告不完整。其他来源不受影响。列表中已公开的线索可以保留发现页依据，但不能把“详情未读取”伪装成详情采集成功。

四条生产允许列表迁移已于 2026-12-07 经批准应用，远程历史九条；其后已完成首次生产采集、草稿复核及 190 条来源收录发布。云端私有候选 685 条，普通访客服务在 2026-12-07T11:16:26Z 返回 207 个开放机会；这些是验收快照，不能视为永久数量。详情见 [生产采集与发布验收](data-reviews/2026-12-07-production-source-expansion.md) 和此前的 [迁移验收](data-reviews/2026-12-07-expanded-sources.md)。导入密钥继续只在服务端进程中使用，不进入源码、Git、浏览器或公开摘要。具体发布与故障恢复见 [数据维护手册](DATA_MAINTENANCE.md)。
