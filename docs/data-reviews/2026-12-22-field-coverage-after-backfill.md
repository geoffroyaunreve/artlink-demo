# Residency Lab 开放项目字段覆盖总表

截至 2026-12-22 新加坡时间 17:36，生产目录 166 个开放项目，其中官网已核实 4 个、来源收录 162 个。以同一批 slug 和前端公开详情映射为统计口径，覆盖率 = 有明确值或明确条件的项目数 / 166，缺口填补率 = 本轮新增已知 / 更新前未知。未建立完整的人工真值集，因此覆盖率不代表提取准确率或召回率。

本次已核对全部开放记录，重跑 162 条匹配原始来源的采集证据。23 条对应已登记官网补读规则，其中 19 条获得可发布补读，更新 113 段补充资料。另 10 条来自已保存证据的重新整理。生产发布 29 条，合计 69 个统计维度单元由未知转为有值（其中金额、语言子维度与父维度存在重叠）；13 个核心申请信息维度由 954/2,158（44.2%）提高至 1,012/2,158（46.9%），填补 58 个核心缺口。两处旧条件已纠正。

## 信息维度

| 维度 | 当前分类 / 口径 | 更新前 | 更新后 | 覆盖率 | 缺口填补率 | 后续优化 |
|---|---|---:|---:|---:|---:|---|
| 国家/地区 | 单一国家、多国、线上 | 166 | 166 | 100.0% | — | 统一国家代码；多地点逐一确认 |
| 城市 | 已知城市、待核实 | 61 | 61 | 36.7% | 0.0% | 机构官网地址与当地公开地理数据交叉核对 |
| 项目类型 | 社区、生态、展览、跨媒介、制作、研究、技术实验、待分类 | 40 | 40 | 24.1% | 0.0% | 补读项目目标，允许多候选及待分类 |
| 创作媒介 | 摄影、绘画、陶艺、表演、影像、声音、写作、跨媒介等 | 137 | 137 | 82.5% | 0.0% | 提取明确接受的创作门类；专向标签要求专门证据 |
| 截止日期 | 固定、滚动、日期待核实 | 166 | 166 | 100.0% | — | 来源日期与官网日期对照，自动下架 |
| 精确截止时刻 | 有时区的时刻；仅日期 | 3 | 3 | 1.8% | 0.0% | 补读申请表截止时间和时区，未写时保留日期精度 |
| 驻留周期 | 单一时长、区间、多档、可选 | 166 | 166 | 100.0% | — | 从项目档期和驻留长度提取 |
| 申请费 | 免申请费、收费、金额明确、待核实 | 70 | 76 | 45.8% | 6.2% | 读申请表及费用减免条件；仅免申请费额外高亮 |
| 申请费金额或明确免费 | 金额+币种、明确免费 | 60 | 66 | 39.8% | 5.7% | 要求明确币种；可减免条件另列 |
| 项目费 | 免费、收费、免费及收费方案 | 93 | 97 | 58.4% | 5.5% | 核对参与者实际支付额，区分押金、食宿附加费 |
| 项目费单一金额或明确免费 | 固定金额、免费 | 39 | 39 | 23.5% | 0.0% | 按周费、起价、房型区间保留原单位，不压成单一数值 |
| 住宿 | 免费、含项目费、提供、补贴、可选、自理 | 112 | 116 | 69.9% | 7.4% | 读房型、FAQ、套餐费用；防止把可选住宿标成均提供 |
| 资助 | 全额、部分、自费、可申请资助、多种方案 | 21 | 26 | 15.7% | 3.4% | 将项目费用、费用减免、补助与不同名额独立识别 |
| 工作室 | 独立、共享、两种、不提供 | 80 | 90 | 54.2% | 11.6% | 读设施与费用包含项目，区分工作台和独立房间 |
| 生活补贴 | 提供、不提供、金额明确 | 56 | 56 | 33.7% | 0.0% | 只认生活/个人补助；材料费及竞赛奖金另保留 |
| 交通支持 | 提供、部分、当地、当地但往返自理、合并补助、自理 | 35 | 40 | 24.1% | 3.8% | 读费用排除项，区分国际往返与接驳、费用上限 |
| 任一明确语言 | 申请、工作、口语要求 | 74 | 78 | 47.0% | 4.3% | 读具体申请语言、FAQ、语言要求；禁止从英文网页推断 |
| 申请语言 | 明确允许提交的语言 | 9 | 9 | 5.4% | 0.0% | 公开申请表、提交说明 |
| 工作语言 | 明确的日常或项目工作语言 | 62 | 65 | 39.2% | 2.9% | 项目 FAQ、工作语言栏目 |
| 口语资格 | 明确口语要求 | 4 | 6 | 3.6% | 1.2% | 提取需掌握的语言及水平，保留或/且关系 |
| 国际资格 | 接受、不接受、有条件限制 | 72 | 74 | 44.6% | 2.1% | 读国籍、居住地、签证及工作资格条款 |
| 学生资格 | 接受、不接受、有条件限制 | 10 | 13 | 7.8% | 1.9% | 读教育阶段、在读状态、毕业要求；缺少条件不推断 |
| 新兴艺术家 | 接受、不接受、有条件限制 | 68 | 70 | 42.2% | 2.0% | 读职业阶段、从业经验要求 |
| 申请材料说明 | 作品集、CV、陈述、计划、推荐信等 | 118 | 129 | 77.7% | 22.9% | 公开申请表、清单、PDF；说明出现不代表清单齐全 |
| 资格说明 | 年龄、地域、身份、媒介、经验等 | 145 | 147 | 88.6% | 9.5% | 读 Who can apply、资格细则与例外 |
| 费用说明文字 | 费用、减免与费用适用条件 | 162 | 162 | 97.6% | 0.0% | 保留可回查文字；有说明不等于金额明确 |
| 项目支持说明文字 | 设施、资助与支持项目 | 165 | 165 | 99.4% | 0.0% | 抽取各子字段；有说明不等于所有支持明确 |
| 主办方介绍 | 有独立机构资料 | 4 | 4 | 2.4% | 0.0% | 匹配机构 About 页，仅制作简短事实摘要 |
| 主办方官网字段 | 有明确独立官网 | 4 | 4 | 2.4% | 0.0% | 从机构档案取得官网，避免把申请表当机构主页 |

说明：明确免费和明确不提供都算有信息。金额维度仅统计单一金额（含明确免费），已有起价或价格区间的记录也可向读者展示；工作语言和口语条件不能代替提交语言。正文类覆盖率只统计有文字，不代表内容完整。日期为目录公开截止日期，已核实等级与日期精度分别统计。

## 当前标签分布

| 维度 | 已知分类与数量 | 待核实/待分类 |
|---|---|---:|
| 项目类型 | 社区 0、生态 2、展览 0、跨媒介 2、制作 28、研究 7、技术实验 1 | 126 |
| 资助 | 全额资助 3、部分资助 5、自费 7、可申请资助 8、多种方案 3 | 140 |
| 申请费 | 免费 39、收费 37 | 90 |
| 项目费 | 免费 28、收费 67、免费与收费方案 2 | 69 |
| 住宿 | 提供（含免费/含费） 109、可选 2、自理 5、补贴 0 | 50 |
| 工作室 | 独立及共享 11、提供 43、共享 35、不提供 1 | 76 |
| 生活补贴 | 提供 35、不提供 21 | 110 |
| 交通 | 提供 2、部分 3、当地 1、当地但往返自理 1、合并补助 8、不提供 25 | 126 |

## 来源差异

| 来源 | 开放项目 | 申请费已知 | 语言已知 | 学生资格已知 | 材料说明 | 资助已知 |
|---|---:|---:|---:|---:|---:|---:|
| Artist Communities Alliance | 62 | 58 | 61 | 10 | 28 | 11 |
| Res Artis | 88 | 11 | 8 | 1 | 88 | 11 |
| Creative West / CaFÉ | 6 | 6 | 2 | 2 | 6 | 0 |
| On the Move | 4 | 0 | 1 | 0 | 1 | 0 |
| AIR_J | 2 | 0 | 2 | 0 | 2 | 0 |
| 官网已核实 | 4 | 1 | 4 | 0 | 4 | 4 |

## 本轮处理及后续重点

- 重点补读官方征集页面，新增 8 组规则，累计登记 23 组。新增规则随现有采集任务复用。取值必须与征集标题、档期及截止日期一致。遇到访问拒绝或无明示日期，暂留待核实。
- 已通过生产草稿发布事务更新 29 个已存在的来源收录项目。Houston Center 的国际申请资格由无条件接受调整为有工作资格限制；Transforming Trash 的交通/材料合并补助调整为无旅费支持，材料补助仍在说明中。核实等级保持来源收录。
- 本轮未发布 7 条异常候选：Woodstock、Cow House 读取失败；Ox-Bow、BRAZZA 截止日期有差异；COEXISTENCE 的语言口径存在冲突（官方明确英语，目录同时列英语、西班牙语）；另 SPACES 的学生资格和 AEGEAN FUTURES 的住宿条件存在冲突。具体统计为 7 条有异常，其中两条读取失败、两条日期差异、三条字段冲突。
- 优先补读 Res Artis 与 On the Move 项目链接。申请费、工作语言、资格存在明显缺口；公开申请表和指南 PDF 是下一阶段重点。语言不能仅从英文网页推断；实际金额和资助条件必须注明币种、适用人群、区间或计费单位。
- 对属于主办方未说明的条件，维持未知状态。学生资格和签证需要明确条款；不将职业阶段、所在地、工作语言推断为资格许可。
- 项目类型的覆盖率仅 24.1%。当前分类规则遇多种目的时保留待分类，下一轮应针对官方项目简介提取明确主目的，判读有文本证据的混合项目。
- 面向读者保留两档整条记录核实等级；补充信息以来源链接追溯。日期、费用、资格、签证、住宿以及交通支持是高影响字段，保留原条件和例外，谨慎显示确定性标签。

## 本次已更新项目

| 项目路径 | 补读段数 | 新增已知维度数 |
|---|---:|---:|
| aca-2027-art-fire-artistic-journeys-forest-stewardship-and-fire-residency | 0 | 2 |
| aca-barn-summerspring-2027-cycle | 0 | 2 |
| aca-braided-histories-basketry-and-eco-dyeing | 8 | 2 |
| aca-call-submissions-onview-artist-residency-program-june-sept-2027 | 7 | 1 |
| aca-good-hart-artist-residency-open-call-residencies-2027-and-early-2028 | 6 | 2 |
| aca-houston-center-contemporary-crafts-call-resident-artists | 5 | 4 |
| aca-new-york-artist-residency-open-call-visual-artists-2027-2028-blanc | 9 | 1 |
| aca-open-call-warp-wood-fellowships-2027-2028 | 0 | 2 |
| aca-residencies-painters-british-school-rome | 6 | 3 |
| aca-sculpture-space-international-artist-residency-2028 | 5 | 1 |
| aca-sediment-what-comes-us | 5 | 2 |
| aca-soaring-gardens-artists-retreat-applications-open | 4 | 2 |
| aca-solitary-retreat-nevada-desert | 6 | 2 |
| aca-surels-place-artist-residency-program-july-december | 0 | 2 |
| aca-transforming-trash-artist-residence-open-call | 5 | 3 |
| aca-vermont-week-open-call | 2 | 1 |
| otm-espacio-mnwal-residency-palestinian-artists-living-palestine-chile | 3 | 5 |
| resartis-autumn-and-winter-residencies-in-rural-tuscany-for-2026 | 0 | 1 |
| resartis-casa-lu-parque-visual-arts-residency-in-mexico-city-2027 | 0 | 2 |
| resartis-casa-lu-sur-visual-arts-and-writing-residencies-in-mexico-city-2027 | 0 | 2 |
| resartis-february-2027-making-research-and-experimentation-textile-residencies-at-studio-h-canada | 0 | 1 |
| resartis-find-your-inspiration-here-2027-artist-residencies-at-studio-h-canada | 0 | 1 |
| resartis-open-call-for-international-artists-2027-kulturfactory-international-artist-residency-in-italy | 0 | 1 |
| resartis-open-call-nature-perception-art-residency-in-a-monastery-2026 | 6 | 5 |
| resartis-open-call-residency-for-one-photographer | 4 | 1 |
| resartis-open-call-sumi-ink-art-residency-autumn-session-november-2027 | 9 | 4 |
| resartis-open-call-sumi-ink-art-residency-spring-session-march-2027 | 9 | 4 |
| resartis-open-call-theatre-performance-residency-in-mexico-city | 8 | 4 |
| resartis-repair-program-1-package-residency-coordinator-guided-stay | 6 | 6 |
