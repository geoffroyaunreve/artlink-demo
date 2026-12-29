import { getOpportunityCodeLabel } from "@/i18n/opportunities";
import type { OpportunityCatalogRow } from "@/modules/opportunities/mapper";

export type ChecklistItem = {
  id: string;
  zh: string;
  en: string;
  kind: "file" | "check";
  source: "explicit" | "suggested";
  evidence?: string;
};

export type ChecklistGroup = {
  id: string;
  zh: string;
  en: string;
  items: ChecklistItem[];
};

const groups = {
  profile: ["个人资料", "Artist information"],
  portfolio: ["作品集", "Portfolio"],
  statement: ["陈述与动机", "Statements"],
  proposal: ["项目计划", "Project proposal"],
  references: ["推荐材料", "References"],
  visa: ["签证材料", "Visa documents"],
  submission: ["申请与核对", "Application checks"],
};

type GroupId = keyof typeof groups;
type Rule = [GroupId, string, ChecklistItem["kind"], string, string, RegExp];

// IDs describe the material, not the language or position of its first mention.
const rules: Rule[] = [
  ["profile", "cv", "file", "个人简历", "CV or résumé", /\b(?:cvs?|curriculum vitae|r[ée]sum[ée]s?)\b|简历|履历/iu],
  ["profile", "bio", "file", "个人简介", "Biography", /\b(?:bio(?:graphy)?|biographical (?:note|statement)|artist[’']?s? narrative)\b|个人简介|艺术家简介|个人介绍/iu],
  ["profile", "contact", "check", "填写姓名和联系方式", "Enter name and contact details", /\b(?:contact (?:details|information)|full name|phone number)\b|联系方式|联系信息/iu],
  ["profile", "website", "check", "填写个人网站或社交账号", "Add website or social links", /\b(?:your (?:artist )?website|website (?:link|and instagram)|social (?:media )?(?:links|handles))\b|个人网站|社交账号|网站和/iu],
  ["profile", "achievements", "check", "列出艺术成就", "List artistic achievements", /\bartistic achievements?\b|艺术成就/iu],
  ["profile", "portrait", "file", "个人照片", "Portrait photo", /\b(?:headshot|portrait (?:photo|image)|photo of yourself)\b|证件照|个人照片/iu],
  ["portfolio", "portfolio", "file", "作品集或作品样本", "Portfolio or work samples", /\b(?:portfolios?|work examples?|(?:work|writing|art|music|audio|video) samples?|samples? of (?:your |visual |written )?work|links? to (?:your |previous )?work|photographic documentation|(?:examples|photographs) of (?:your|their) work|recent (?:art)?works?|images|manuscript|work links?)\b|作品(?:集|图|样本|链接)|写作样本|张图片/iu],
  ["portfolio", "captions", "file", "作品清单与图注", "Work list and captions", /\b(?:(?:image|work|slide) list|captions?|descriptions? of (?:each|your) work)\b|作品清单|作品说明|图片清单|图注/iu],
  ["statement", "artist-statement", "file", "艺术家陈述", "Artist statement", /\b(?:artist(?:[’']s)?|artistic|practice) statement\b|艺术家陈述|创作陈述|艺术陈述/iu],
  ["statement", "motivation", "file", "动机信或兴趣陈述", "Motivation or statement of interest", /\b(?:motivation(?! video)|(?:statement|letter) of (?:interest|intent|purpose)|cover letter)\b|动机(?:说明|信)|兴趣陈述|意向信/iu],
  ["statement", "intro-video", "file", "申请视频", "Application video", /\b(?:motivation|introductory|introduction|minute) video\b|动机视频|介绍视频/iu],
  ["proposal", "proposal", "file", "项目计划书", "Project proposal", /\b(?:proposal|project (?:plan|outline|description|summary|intent)|proposed (?:residency )?project|description of (?:the )?work you intend)\b|项目(?:计划|提案|说明|方案|意向)|驻留计划/iu],
  ["proposal", "proposal-method", "check", "说明创作或研究方法", "Explain the creative or research process", /\b(?:methodology|research methods?|creative[- ]process)\b|研究方法|创作过程|创作方法/iu],
  ["proposal", "timeline", "file", "项目时间表", "Project timeline", /\b(?:(?:project |work |production )?timeline|(?:project|work|production) schedule|schedule of work|budget and a schedule)\b|项目时间表|实施进度|工作时间表/iu],
  ["proposal", "budget", "file", "项目预算", "Budget", /\b(?:budget)\b|预算/iu],
  ["proposal", "sketch", "file", "方案草图", "Sketch or visual concept", /\b(?:sketch(?:es)?|visual concept|concept drawing)\b|草图|效果图/iu],
  ["proposal", "equipment", "file", "设备与技术需求", "Equipment and technical needs", /\b(?:equipment (?:needs|requirements)|technical (?:rider|needs|requirements)|technical-support needs)\b|设备需求|技术(?:支持)?需求/iu],
  ["references", "references", "file", "推荐信或支持信", "Recommendation or support letters", /\b(?:(?:reference|support|recommendation) letters?|letters? of (?:recommendation|support|reference)|recommendations?)\b|推荐信|支持信/iu],
  ["references", "referees", "check", "确认推荐人及联系方式", "Confirm referees and contact details", /\b(?:referees|recommenders|references|reference contacts?)\b|推荐人(?:的)?(?:信息|联系方式)/iu],
  ["visa", "passport", "file", "护照资料页", "Passport copy", /\bpassport\b(?![- ](?:size|photo))|护照/iu],
  ["visa", "visa", "file", "签证或居留许可", "Visa or residence permit", /\b(?:visa(?: copy| documents?| application| form)|valid visa|visa and|residence permit|work permit|green card|proof of (?:a )?visa|visa(?=[,.]|$))\b|签证(?:材料|申请表|复印件|扫描件|证明|(?=[，。、]|$))|居留许可/iu],
  ["visa", "invitation", "file", "邀请函", "Invitation letter", /\b(?:invitation letter|letter of invitation)\b|邀请函/iu],
  ["visa", "insurance", "file", "保险证明", "Proof of insurance", /\b(?:(?:health|travel|medical) insurance|insurance (?:certificate|policy)|(?:proof|certificate) of [^.;]{0,40}insurance)\b|保险(?:凭证|证明|单)|旅行保险|医疗保险/iu],
  ["submission", "form", "file", "填写申请表", "Complete application form", /\b(?:(?:application|web|online|official) form|(?:fill (?:in |out )?|complete |submit )(?:the )?form)\b|申请表|在线表格|提交表格/iu],
  ["submission", "dates", "check", "确认首选驻留日期", "Confirm preferred residency dates", /\b(?:preferred (?:residency )?(?:dates?|time|period|session|month)|session preferences|check-in and check-out dates|your availability)\b|首选(?:驻留)?(?:日期|档期|时间)|可参加档期/iu],
  ["submission", "duration", "check", "说明所需驻留时长", "Specify time needed on site", /\b(?:time (?:needed|required) on[- ]site|preferred (?:residency |dates and )?duration|length of stay requested)\b|所需驻留时长|期望驻留时长|需要驻留多久/iu],
  ["submission", "supplement", "check", "核对征集指定的补充内容", "Check call-specific instructions", /\b(?:include the required|disclose (?:the )?use of|explain the artistic intent|describe technical feasibility)\b|须包含|披露申请|说明艺术意图|说明项目技术可行性/iu],
  ["submission", "format", "check", "核对文件格式、大小与篇幅", "Check format, size and length limits", /\b(?:pdfs?|docx?|jpe?g|png|mp4|mp3|\d+ (?:words|pages|characters))\b|\d+\s*(?:MB|GB|字|页|分钟)/iu],
];

const instruction = /\b(?:submit|send|upload|attach|provide|please include|must include|application (?:materials|must|should)|applicants? (?:must|should)|required to|requested documents|application requires|application documents|required documents|how to apply|to apply)\b|提交|上传|请提供|申请材料|申请须知|申请需附/iu;
const excluded = /\b(?:optional|possibly|not (?:required|necessary|needed)|(?:do|does|must|should) not (?:send|submit|include|attach|provide)|no (?!more|less|later|larger|bigger|greater|earlier|than|limit|set number|application fee)|will not see)\b|可选|选填|无需|不需要|不必|请勿|不要求/iu;
const unrelated = /\b(?:will receive|if you are selected|upon acceptance|we (?:provide|offer|can send|will send)|can provide|provided by|selection committee|jury members?|selection is based|awarded based on|portfolio review|financial aid budget|support regarding a visa|recommendations (?:and consultation|on|for (?:travel|accommodation))|provide recommendations and assist)\b|(?:主办方|机构)(?:可|将|会)|可为.{0,20}提供|由主办方提供|入选后/iu;
const limits = /\d|pdf|docx?|jpe?g|png|words|pages|characters|minutes|sentences|张|件|分钟|句话/iu;

function excerpts(row: OpportunityCatalogRow) {
  const program = row.residency_programs;
  const lines = new Set<string>();
  function collect(text: string | null, listed: boolean) {
    if (!text) return;
    let list = false;
    const parts = text.split(/(?<=[.!?])\s+|(?<=[。！？;；])|\n+|•|\s+[–—]\s+|,?\s+but\s+|，但|[,，]\s*(?=(?:optional|no |请勿|无需|可选|选填|不需))/iu);
    for (const part of parts) {
      const line = part.replace(/https?:\/\/[^\s]+/giu, "").trim().replace(/\s+/gu, " ");
      if (!line) continue;
      // Narrative fields need a submission instruction, including a preceding list heading.
      const directed = instruction.test(line);
      const applies = listed || list || directed || excluded.test(line);
      list = (directed && /[:：]$/u.test(line)) || (list && !/[.!?。！？]$/u.test(line));
      if (applies && !unrelated.test(line)) lines.add(line);
    }
  }
  for (const text of [...row.requirements_zh, ...row.requirements_en]) collect(text, true);
  for (const text of [row.source_description_en, row.source_summary_en, program.description_zh, program.description_en,
    program.summary_zh, program.summary_en,
    ...row.eligibility_zh, ...row.eligibility_en, row.support_details_zh, row.support_details_en, row.cost_details_zh, row.cost_details_en]) {
    collect(text, false);
  }
  return lines;
}

export function buildChecklist(row: OpportunityCatalogRow): ChecklistGroup[] {
  const lines = excerpts(row);
  const matched = new Map<string, string>();
  const omitted = new Set<string>();
  for (const [, id, , , , pattern] of rules) {
    for (const line of lines) {
      const index = line.search(pattern);
      if (index < 0) continue;
      if (excluded.test(line)) {
        omitted.add(id);
        continue;
      }
      if (matched.has(id) && !limits.test(line)) continue;
      const start = line.length > 200 ? Math.max(0, index - 70) : 0;
      const end = Math.min(line.length, start + 200);
      matched.set(id, (start ? "…" : "") + line.slice(start, end) + (end < line.length ? "…" : ""));
      if (limits.test(line)) break;
    }
  }

  // Offer common documents only when the call does not give its own document list.
  const noDocuments = [...lines].some(line => /\b(?:no (?:application )?(?:documents|materials|attachments|files)|do not (?:attach|send|upload) any (?:files|documents|materials))\b|无需(?:上传|提交)(?:任何)?(?:材料|文件)/iu.test(line));
  const hasDocuments = rules.some(([group, id, kind]) => group !== "submission" && kind === "file" && matched.has(id));
  const result = new Map<GroupId, ChecklistItem[]>();
  function add(group: GroupId, id: string, kind: ChecklistItem["kind"], zh: string, en: string, evidence?: string) {
    const items = result.get(group) ?? [];
    items.push({ id, kind, zh, en, ...(evidence ? { source: "explicit" as const, evidence } : { source: "suggested" as const }) });
    result.set(group, items);
  }
  for (const [group, id, kind, zh, en] of rules) {
    const fallback = !noDocuments && !hasDocuments && ["cv", "portfolio", "artist-statement", "proposal"].includes(id);
    if (matched.has(id) || (fallback && !omitted.has(id))) add(group, id, kind, zh, en, matched.get(id));
  }
  if (result.has("profile")) add("profile", "profile-review", "check", "核对个人信息是否最新", "Check that personal details are current");
  if (result.has("portfolio")) add("portfolio", "portfolio-review", "check", "核对作品数量和文件或链接能否打开", "Check sample count and open each file or link");
  if (result.has("statement")) add("statement", "statement-review", "check", "核对陈述是否回应征集主题", "Check that the statement addresses the call");
  if (result.get("proposal")?.some(item => item.id === "proposal")) {
    add("proposal", "proposal-goal", "check", "说明项目目标与驻留的关联", "Explain the goal and why this residency fits");
    if (!matched.has("proposal-method") && !omitted.has("proposal-method")) add("proposal", "proposal-method", "check", "说明创作或研究方法", "Explain the creative or research process");
    add("proposal", "proposal-outcome", "check", "说明预期成果", "Describe expected outcomes");
  }
  if (result.has("references")) add("references", "reference-review", "check", "核对推荐材料的提交方式与截止时间", "Confirm how and when references are due");
  if (result.get("visa")?.length === 1) add("visa", "validity", "check", "核对证件有效期与驻留日期", "Check document validity for the stay");
  if (row.application_languages.length) {
    const languages = (locale: "zh" | "en") => row.application_languages.map(code => getOpportunityCodeLabel("language", code, locale)).join(" / ");
    add("submission", "language", "check", "核对申请语言", "Check application language", languages("zh") + " · " + languages("en"));
  }
  if (row.application_fee_status === "paid") {
    add("submission", "application-fee", "check", "确认申请费支付安排", "Confirm application fee payment", "需支付申请费 · Application fee applies");
  }
  add("submission", "review-call", "check", "核对官方征集要求", "Review the official call");
  add("submission", "review-submission", "check", "核对提交渠道和截止时间", "Check submission channel and deadline");
  return [...result].map(([id, items]) => ({ id, zh: groups[id][0], en: groups[id][1], items }));
}
