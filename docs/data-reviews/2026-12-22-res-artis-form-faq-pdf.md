# 2026-12-22 Res Artis 申请表、FAQ 与 PDF 补读

本轮在同一批 88 个 Res Artis 开放机会的 162 条全站来源收录记录范围内进行专项处理。检查已有来源链接，实际读取探测 100 个不同的公开 URL，另检查 20 个相关后续页面（含申请表和 FAQ）；部分页面访问失败或未提供可匹配的当期信息。PDF 使用 Poppler 文本提取并验证征集档期及截止日期。

生产发布 13 个既有项目，保存 76 段补充证据，填补 32 个统计维度单元（含子维度重叠）。13 个核心申请信息维度覆盖率由 30.2% 提高至 32.3%，新增 24 个核心已知字段。核实等级保持来源收录，总目录仍有 166 个开放机会。

| 维度 | 补读前 | 补读后 | 当前覆盖率 | 仍缺失 |
|---|---:|---:|---:|---:|
| 申请费 | 11 | 13 | 14.8% | 75 |
| 申请费金额或明确免费 | 8 | 11 | 12.5% | 77 |
| 项目费 | 43 | 45 | 51.1% | 43 |
| 住宿 | 51 | 53 | 60.2% | 35 |
| 资助 | 11 | 14 | 15.9% | 74 |
| 工作室 | 31 | 36 | 40.9% | 52 |
| 生活补贴 | 2 | 2 | 2.3% | 86 |
| 交通支持 | 14 | 18 | 20.5% | 70 |
| 任一语言信息 | 9 | 12 | 13.6% | 76 |
| 申请语言 | 5 | 5 | 5.7% | 83 |
| 工作语言 | 3 | 5 | 5.7% | 83 |
| 口语要求 | 2 | 5 | 5.7% | 83 |
| 国际申请资格 | 7 | 9 | 10.2% | 79 |
| 学生资格 | 1 | 1 | 1.1% | 87 |
| 新兴艺术家资格 | 8 | 8 | 9.1% | 80 |
| 申请材料说明 | 88 | 88 | 100.0% | 0 |
| 申请资格说明 | 70 | 71 | 80.7% | 17 |

## 主要证据与结果

- [Toma House AIR 指南 PDF](https://tomaunrestored.com/artistresidency/wp-content/uploads/2026/11/Application-Guidelines_Sumi-Ink-Art-2027_Toma-House-AIR.pdf)：春秋两档分别核对截止日期，补充英语授课、英语能力、签证、无电梯建筑、25% 押金及取消退款条件。保留各档原价格。
- [Green Olive Arts 公开申请表](https://www.jotform.com/form/242961613995569)及 [FAQ](https://www.greenolivearts.com/residency-faq)：明确 200 MAD 申请费、秋季共享/独立工作室的不同价格、基本英语、住宿自理、申请材料及取消条件，区分当地接驳。
- [La Baldi FAQ](https://www.cultivateprojects.net/faq-la-baldi)：明确免费申请，补充收费、可申请的驻留费用资助、住宿与交通条件。1 月 2 日是资助申请截止，普通申请仍有后续档期。
- [Studio H FAQ](https://studiohcanadaresidency.ca/faq/)：两条 2027 项目补充收费及押金说明、住宿、共享工作室、当地接驳和自筹费用。明确需提前取得适用签证才可申请，因此修正原国际资格标签。
- [Fish Factory 项目页](https://fishfactory.is/music-residency/)及[表单](https://fishfactory.is/residency-application/?programme=music)：工作设施、申请要求、当地接送。修正无交通支持为往返自理但有当地接驳。
- [Åland 申请指南](https://kokarkultur.wordpress.com/apply/)：每日每人 10 EUR，明确接受瑞典语、芬兰语、英语申请，补全 PDF 材料清单。
- [Kolodium Glass](https://www.kolodiumglass.cz/residencies)：明确玻璃铸造课程的费用范围、设施与住宿条件，避免混入同机构其他课程。
- [Cow House 公开申请表](https://cowhousestudios.com/residencies/parenting-artist-residency-2027/apply)：抽取家庭说明、作品集及其他申请材料。
- [Casa Lü Parque](https://www.casalu.org/applynow)、[Casa Lü Sur](https://www.elsurmx.art/applynow) 和 [Eutopia 公开申请](https://eutopiaart.com/apply-now)：明确申请免费。Casa Lü 原有免费字段已获得独立表单证据。

## 自动采集与边界

已接入多文档补读，固定登记链接并检查子页面仍由官网链接。PDF 需在采集机器安装 Poppler 的 pdftotext（当前 Mac 可用），或通过 RESIDENCY_PDFTOTEXT 指定程序。文本优先，最多读取 25 页，限制响应大小与等待时间；无法读取时保留已发布资料。对于共享年度申请表或 FAQ，须确认该项目明确适用的年份或档期；公开目录日期与滚动申请分别记录语义，未将通用表单当成独立确认的截止时刻。

部分 Google Forms 短链接返回 401，部分站点返回 403 或验证页，未继续访问受限内容。Hyogu、Kintsugi 与 BRAZZA 等目录日期和官网日期有差异；AEGEAN FUTURES 住宿可选条件仍待继续确认。下一阶段优先扩展来源专属申请表和指南，特别是申请费、资格限制与资助。

## 更新项目

| 项目 | 新增补读段数 | 新生已知维度数 |
|---|---:|---:|
| resartis-casa-lu-parque-visual-arts-residency-in-mexico-city-2027 | 1 | 0 |
| resartis-casa-lu-sur-visual-arts-and-writing-residencies-in-mexico-city-2027 | 1 | 0 |
| resartis-find-your-inspiration-here-2027-artist-residencies-at-studio-h-canada | 8 | 4 |
| resartis-february-2027-making-research-and-experimentation-textile-residencies-at-studio-h-canada | 8 | 4 |
| resartis-fall-2027-artist-residency-in-morocco-with-green-olive-arts | 12 | 7 |
| resartis-la-baldi-residency-4 | 9 | 5 |
| resartis-open-call-nature-perception-art-residency-in-a-monastery-2026 | 1 | 2 |
| resartis-open-call-sumi-ink-art-residency-autumn-session-november-2027 | 5 | 3 |
| resartis-open-call-sumi-ink-art-residency-spring-session-march-2027 | 5 | 3 |
| resartis-parenting-artist-residency-2027 | 4 | 1 |
| resartis-residency-for-glassmakers-and-artists-june-2026 | 8 | 1 |
| resartis-the-aland-archipelago-guest-artist-residence-2 | 6 | 0 |
| resartis-music-residency-fish-factory-creative-centre-of-stodvarfjordur-2027 | 8 | 2 |
