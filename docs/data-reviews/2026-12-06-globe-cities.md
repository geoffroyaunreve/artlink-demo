# 地球城市定位补充 — 2026-12-06

产品口径：地球仅展示已发布、仍开放的“官网已核实”机会。场地没有公开精确 GPS 不构成排除理由；官方资料能证明所在城市或城镇，且城市中心坐标有可靠依据即可。地图标记不是场地导航地址。目录的两档展示口径不变。

## 本次四个城市

| 项目 | 官方地点依据 | 城市代表点（纬度，经度）与坐标来源 |
| --- | --- | --- |
| Adirondack Experience | [2027 官方征集](https://www.theadkx.org/adirondack-experience-artist-in-residence/) 及其页尾地址确认 Blue Mountain Lake, New York。不要混淆同名湖泊与聚落。申请期至 2026-12-11。 | 43.85250, -74.47111；[Blue Mountain Lake 聚落条目](https://en.wikipedia.org/wiki/Blue_Mountain_Lake_(hamlet),_New_York) |
| AIR InSILo | [About](https://in-silo.com/about) 明确 Hollabrunn, Lower Austria；[2027 Stage 1 征集](https://in-silo.com/open_call_2027_stage_1) 至 2026-12-30 23:00 CET。不能使用维也纳坐标代替。 | 48.567, 16.100；[Hollabrunn 城市条目](https://en.wikipedia.org/wiki/Hollabrunn) |
| Cove Park | [官方联系方式](https://covepark.org/about/contact/) 明确 Cove, Argyll & Bute, G84 0PE, Scotland；[本届征集](https://covepark.org/awarded-residencies-2027-2028/) 仍列 2026-12-11。不得误用英国其他同名 Cove。 | 55.998, -4.852；[Cove, Argyll 聚落条目](https://en.wikipedia.org/wiki/Cove,_Argyll_and_Bute) |
| Maja Arte Contemporanea | [2027 官方征集](https://www.majartecontemporanea.com/en/artists-residency-2027/) 标为 Todi；实际住所是距 Todi 约 8 公里的乡村庄园。使用托迪代表点，不把机构位于罗马的通讯地址当作驻留地点。截止 2026-12-31 23:59 意大利时间。 | 42.78200, 12.40693；[Todi 城市条目](https://en.wikipedia.org/wiki/Todi)，按现有数据库的五位小数精度舍入 |

本次实际读取上述官方页面和城市条目。只补充四个既有长期项目的 `mapLocation`，机会的截止原文、核实等级、核实日期、申请条件和原始发布时间保持不变；此次定位复核不冒充一次新的完整机会核实。

Humboldt 和 Vene.Re 仍有多个地点，不指定一个猜测的中心点。八条“来源收录”保留目录可见性，不因地图坐标而升级或进入地球。

## 验证与执行

地球筛选集中在机会服务的 `selectGlobeOpportunities`，测试覆盖有坐标的来源级条目仍被排除，以及缺少城市或坐标的排除。数据仍通过既有草稿、复核、明确发布流程更新，不直接改公开表、不修改 schema、不新增迁移。

- 本地和生产均先保存恰好四份草稿；保存后逐表比对，原公开目录没有变化。逐份比对完整草稿后，使用既有发布函数、禁止归档恢复，完成明确发布。
- 发布后逐表比对：仅上述四个项目的三个地图字段及正常的 `updated_at` 变化。机会的其他字段（包括原始发布时间）、其他项目、采集候选和采集运行记录均未改变，行数未增加。
- 本地和生产机构 / 长期项目 / 机会均为 28 / 28 / 28；本次四份草稿均已消费。本地原有一份无关草稿保留；生产草稿为零。
- 本地及生产普通访客读取：开放目录 18（官网已核实 10、来源收录 8），中英文地球均为 8。地球只展示正面标记，不表示八个标签会同时出现在屏幕内。
- 31 个单元测试、23 个地图约束 / RLS / 草稿发布数据库测试，以及 2 个地球标签链接 / 定位悬浮 E2E 冒烟测试通过。TypeScript、相关 ESLint 与生产构建通过。
