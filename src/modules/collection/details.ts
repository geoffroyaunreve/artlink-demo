import type { CollectionItem, SourceDetailSection } from "@/modules/collection/schemas";
import { sourceEligibilityFacts, sourceFundingType } from "@/modules/collection/eligibilityFacts";
import { sourceFeeAndSupportFacts } from "@/modules/collection/feeFacts";

// Source labels, not inferred eligibility or invented financial promises.
const fields: Array<[string, SourceDetailSection["kind"] | null]> = [
  ["Duration of residency", "duration"], ["Residency Length", "duration"], ["Residency period", "duration"], ["Program Dates", "duration"],
  ["Fees and support", "cost"], ["Application Fee", "cost"], ["Residency Fees", "cost"], ["Fee Details", "cost"],
  ["Pay by artists / Support for artists", "cost"], ["Program Fee", "cost"], ["Programme Fee", "cost"], ["Entry Fee", "cost"],
  ["Artist Stipend", "support"], ["Travel Stipend/Material Stipends", "support"],
  ["Grant/Scholarship/Other Funding Support Details", "support"], ["Grant/Scholarship/other Funding Support", "support"],
  ["Stipends and Other Support", "support"], ["Meals Provided", "support"], ["Type of Housing", "support"],
  ["Studios/Special Equipment", "support"], ["Studio / Workspace", "support"], ["Accommodation", "support"], ["Travel Support", "support"],
  ["Disciplines, work equipment and assistance", "support"],
  ["Application information", "requirements"], ["Selection process", "requirements"],
  ["Application Information", "requirements"], ["How to apply", "requirements"], ["How to Apply", "requirements"],
  ["Application process", "requirements"], ["Application Process", "requirements"],
  ["Application materials", "requirements"], ["Application Materials", "requirements"], ["What to submit", "requirements"],
  ["Required Documents", "requirements"], ["Application requirements", "requirements"], ["Application Requirements", "requirements"],
  ["Work Sample Requirements", "requirements"],
  ["Additional Eligibility Information", "eligibility"], ["Eligibility & Artistic Media Supported", "eligibility"],
  ["Qualification", "eligibility"], ["Eligibility criteria", "eligibility"], ["Eligibility Criteria", "eligibility"],
  ["Eligibility", "eligibility"], ["Who can apply", "eligibility"], ["Who Can Apply", "eligibility"],
  ["Stage of Career", "eligibility"], ["Collaborative Residency", "eligibility"], ["Companions", "eligibility"], ["Family Friendly", "eligibility"],
  ["Country of Residence", "eligibility"], ["Country of Citizenship", "eligibility"],
  ["Languages", "eligibility"], ["Application languages", "eligibility"], ["Application language", "eligibility"], ["Application Languages", "eligibility"], ["Application Language", "eligibility"],
  ["Working languages", "eligibility"], ["Working language", "eligibility"], ["Working Languages", "eligibility"], ["Working Language", "eligibility"],
  ["Programme languages", "eligibility"], ["Program languages", "eligibility"], ["Residency languages", "eligibility"],
  ["Support includes the following", "support"], ["The residency includes", "support"],
  ["Description", "overview"],
  ...["Average Number of Artists in Residence at a Time", "Discipline",
    "Additional Expectations/Opportunities", "Residency Experience Summary",
    "Accessibility Statement/Info Page", "Accessible Housing", "Studios/Facilities Accessibility",
    "Application and Notification", "Selection Criteria", "Residency Periods", "Artist Inquiries",
    "Number of Artists Accepted in Most Current Year", "Total Applicant Pool in Most Current Year", "Application Type",
    "Expectations towards the artist", "Residency location", "Contact", "Post navigation", "Search current open calls", "Jump to", "Legal Agreement", "Terms to Apply", "Location Eligibility Type",
  ].map((label): [string, null] => [label, null]),
];
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
const labels = [...new Map(fields.map(([label, kind]) => [label, { label, kind }])).values()];
const markerPattern = new RegExp(`\\b(${labels.map(({ label }) => escape(label)).sort((a, b) => b.length - a.length).join("|")})\\b`, "gu");

// Recover explicit applicant conditions and submission instructions even when
// directories place them inside descriptions or funding/discipline sections.
const applicantCondition = /\b(?:artists? (?:of all nationalities|may apply from anywhere in the world|at all career stages|at all stages of their (?:careers|practice))|(?:open (?:internationally )?to|welcomes?|invites?|dedicated to) [^.!?\n]{0,130}(?:artists?|students?|applicants?|nationalities)|(?:emerging|early-career)[^.!?\n]{0,90}artists? (?:are eligible|are welcome|cannot apply|are not eligible)|students? (?:may apply|are (?:not )?eligible|cannot apply)|(?:applicants?|artists?|residents?) [^.!?\n]{0,100}(?:must (?:be|reside|live|complete)|(?:cannot|must not|may not) be (?:currently )?enrolled)|students? who are enrolled|all residency categories are open: [^.!?\n]{0,100}student artist fellow)\b/iu;
const documents = /\b(?:portfolio|work samples?|images?|photographs?|CV|curriculum vitae|r[ée]sum[eé]|artist(?:[’']s)? statement|bio(?:graphy)?|(?:project|residency|written) proposal|manuscript|work sample|motivation letter|letter of intent|references?|application form)\b/iu;
const submissionInstruction = /\b(?:applications? (?:must|should|requires?|include)|applicants? (?:must|should|are required to)|(?:all )?applicants? must (?:also include|prepare)|(?:please |must|required to )(?:submit|provide|upload|include|send)|(?:submit|upload) (?:an? |the |your |\d+[-–]\d+ |\d+ )?(?:portfolio|CV|bio|images?|work samples?)|apply by (?:emailing|sending)|download and fill (?:in |out )?(?:the |an? )?application form|portfolio of the artist:)\b/iu;
const explicitLanguage = /\b(?:(?:applications? (?:must|should|can|may) be (?:written|submitted)|applications? (?:are accepted|accepted)|(?:submit|prepare) (?:all |the following )?(?:application )?materials) in|(?:working|programme|program|residency) languages? (?:is|are)|(?:programme|program|residency) (?:is conducted|takes place|is held) in|we work in|(?:working knowledge of|proficiency in|fluency in) [a-z]+ (?:is|are) required|(?:applicants|artists|residents) must speak|ability to (?:speak and read|communicate effectively in)|ability to communicate in [a-z]+ or [a-z]+|all[- ]English supported lessons|(?:all )?lessons (?:are )?supported by (?:a dedicated )?[a-z]+-English interpreter|show proof of [a-z]+ language skills)\b/iu;

export function applicationEvidence(text: string, sourceUrl: string): SourceDetailSection[] {
  const result: SourceDetailSection[] = [];
  const body = text.split(/\b(?:Post navigation|Search current open calls)\b/u)[0];
  for (const sentence of body.split(/(?<=[.!?])\s+|\n+/u)) {
    const excerpt = sentence.trim().replace(/\s+/gu, " ");
    if (!excerpt || excerpt.length > 1800 || /…|\.\.\.|\bUrl\/web link to application\b/u.test(excerpt)) continue;
    if (applicantCondition.test(excerpt) || explicitLanguage.test(excerpt)) {
      result.push({ kind: "eligibility", label: "", text: excerpt, sourceUrl });
    }
    if (documents.test(excerpt) && submissionInstruction.test(excerpt)) {
      result.push({ kind: "requirements", label: "", text: excerpt, sourceUrl });
    }
  }
  return result;
}

export function extractSourceDetails(body: string, sourceUrl: string): SourceDetailSection[] {
  body = body.split(/\b(?:Post navigation|Search current open calls)\b/u)[0];
  const result: SourceDetailSection[] = [];
  const add = (kind: SourceDetailSection["kind"], label: string, value: string) => {
    const text = value.replace(/\s+/gu, " ").trim().replace(/^[:：]\s*/u, "");
    if (!text || /^(?:N\/A|not specified|not stated|none)$/iu.test(text)) return;
    // ACA's generic Languages field describes the programme. An unrelated
    // occurrence of the word in prose must not become an applicant condition.
    if (label === "Languages" && (!sourceUrl.startsWith("https://artistcommunities.org/")
      || !/^(?:(?:English|Spanish|French|German|Italian|Japanese|Chinese|Mandarin|Portuguese|Korean|Swedish|Finnish|Dutch|Other)\s*)+$/iu.test(text))) return;
    if (!result.some((item) => item.kind === kind && item.label.toLowerCase() === label.toLowerCase() && item.text === text)) {
      result.push({ kind, label, text, sourceUrl });
    }
  };
  const markers = [...body.matchAll(markerPattern)];
  for (let index = 0; index < markers.length; index += 1) {
    const marker = markers[index];
    const field = labels.find((entry) => entry.label.toLowerCase() === marker[1].toLowerCase())!;
    if (!field.kind) continue;
    const start = marker.index! + marker[0].length;
    const end = markers[index + 1]?.index ?? body.length;
    add(field.kind, marker[1], body.slice(start, end));
  }
  // Some directory descriptions flatten application instructions into a single
  // paragraph, even joining a heading to the preceding word. Match an explicit
  // checklist introduction and stop before the next field or contact section.
  const checklistPattern = /(?:to complete your application,?\s*please have the following materials ready\s*:|send the following information to|please (?:submit|provide|include) the following (?:materials|documents|information)\s*:)/giu;
  for (const match of body.matchAll(checklistPattern)) {
    const start = match.index! + match[0].length;
    // Words such as Contact and Accommodation can themselves be checklist
    // items. End only at a clear following directory field or new section.
    const nextField = markers.find((marker) => marker.index! >= start
      && /^(?:Artist Stipend|Travel Stipend\/Material Stipends|Residency Fees|Application Fee|Application Type|Post navigation|Search current open calls)$/u.test(marker[1]))?.index ?? body.length;
    const text = body.slice(start, nextField).split(/\b(?:If you have any questions|Deadline\s+\d|For more information)\b/iu)[0];
    if (/\b(?:portfolio|work samples?|CV|curriculum vitae|artist statement|(?:project|residency) proposal)\b/iu.test(text)) {
      add("requirements", "Application materials", text);
    }
  }
  // Short, explicit factual sentences cover narrative announcements as well as
  // sources with labelled fields. They do not turn a mention into a boolean.
  const sentences = body.split(/(?<=[.!?])\s+|\n+/u).map((text) => text.trim()).filter(Boolean);
  const rules: Array<[SourceDetailSection["kind"], RegExp]> = [
    ["duration", /\b(?:duration|length of (?:the )?residency|residency (?:period|dates)|residency.{0,60}\b(?:weeks?|months?)\b|(?:\d+|one|two|three|four|six|eight|twelve|month|week)[- ](?:days?|weeks?|months?|long)(?: artistic)? (?:residency|opportunity))\b/iu],
    ["cost", /\b(?:application fee|programme? fee|residency fee|cost of (?:the )?residen|paid by (?:the )?(?:artist|participant)|self-funded)\b/iu],
    ["support", /\b(?:provided with|provides? (?:a |an |the |participants|artists)|will (?:receive|be offered)|covers? (?:travel|accommodation|housing)|stipend|scholarship|(?:accommodation|housing|lodging|room and board) (?:is|are) (?:not )?provided|share housing)\b/iu],
    ["requirements", /\b(?:must (?:submit|upload|provide)|application (?:folder|file|must|should)|required documents|submit.{0,80}\b(?:portfolio|cv|proposal)|(?:send|upload|include).{0,60}\b(?:portfolio|cv|proposal))\b/iu],
    ["eligibility", /\b(?:eligible|eligibility|applicants? (?:must|should|from)|open (?:to|for) (?:[a-z-]+ ){0,3}(?:artists|all|individuals)|(?:the |this )?residency is open to both (?:experienced|emerging|professional)\b|dedicated to (?:emerging|artists)|(?:welcomes?|invites?) (?:[a-z-]+ ){0,5}artists|artists (?:of any|from|aged|must)|(?:artists|creatives|writers|musicians|performers|researchers)\b[^.!?]{0,100}\b(?:are welcome to apply|are encouraged to apply)|aged? \d)\b/iu],
  ];
  for (const [kind, pattern] of rules) {
    if (result.some((item) => item.kind === kind)) continue;
    for (const sentence of sentences.filter((text) => text.length < 1800 && pattern.test(text)).slice(0, 2)) add(kind, "", sentence);
  }
  // Labelled fields can coexist with additional explicit facts elsewhere.
  const explicitFacts: Array<[SourceDetailSection["kind"], RegExp]> = [
    ["cost", /\b(?:no application fee|no fee to apply|application fee (?:is|of)|(?:program(?:me)?|residency) fees? (?:is|are|range)|(?:residency|program(?:me)?) is (?:fully|partially|self)[- ]funded)\b/iu],
    ["support", /\b(?:scholarships? (?:are|is) available|(?:artists|residents|participants) (?:will receive|are provided with|will be provided with) [^.!?]{0,65}\bstipend|(?:accommodation|housing) (?:is )?(?:provided|included|not provided)|(?:travel (?:expenses|costs)|airfare) (?:are|is) (?:covered|not covered|fully covered|partially covered)|reimbursed round-trip (?:transportation|travel|airfare))\b/iu],
  ];
  for (const [kind, pattern] of explicitFacts) {
    for (const sentence of sentences.filter((text) => text.length < 700 && pattern.test(text))) {
      if (!result.some((section) => section.kind === kind && section.text.includes(sentence))) add(kind, "", sentence);
    }
  }
  for (const section of [...result.flatMap((entry) => applicationEvidence(entry.text, entry.sourceUrl)), ...applicationEvidence(body.slice(0, markers[0]?.index ?? body.length), sourceUrl)]) {
    if (!result.some((entry) => entry.kind === section.kind && (entry.text.includes(section.text) || section.text.includes(entry.text)))) {
      add(section.kind, section.label, section.text);
    }
  }
  for (const sentence of body.split(/\b(?:Post navigation|Search current open calls)\b/u)[0].split(/(?<=[.!?])\s+|\n+/u)) {
    if (sentence.length < 700 && /^(?:Ability to communicate in [a-z]+ or [a-z]+\.|[＊* ]*All[- ]English supported lessons\b)/iu.test(sentence.trim())) {
      add("eligibility", "", sentence);
    }
  }
  const support = body.match(/\bSupport\s+(Travel\b[\s\S]*?)(?=Deadline:|$)/u)?.[1];
  if (support) add("support", "Support", support);
  const residencyDates = body.match(/\bresidency\b[^.]{0,180}?\bfrom (\d{1,2}\s+[A-Za-z]+\s*[–-]\s*\d{1,2}\s+[A-Za-z]+\s+20\d{2})/iu)?.[1];
  if (residencyDates) add("duration", "Residency dates", residencyDates);
  return result.slice(0, 40);
}

// Publish complete application-related sections, not the collected article.
// General overview remains a short source excerpt; the full article stays private.
export function publicSourceDetails(item: Pick<CollectionItem, "bodyText" | "sourceUrl" | "details">) {
  const extracted = extractSourceDetails(item.bodyText, item.sourceUrl);
  const all = [...extracted, ...(item.details ?? []).filter((section) => !extracted.some((fresh) =>
    fresh.kind === section.kind && fresh.label === section.label && fresh.sourceUrl === section.sourceUrl
    && fresh.text.startsWith(section.text.replace(/…$/u, ""))))];
  const selected: SourceDetailSection[] = [];
  const priority = (label: string) => /Application Fee|Residency Fees|Artist Stipend|Qualification|Eligibility Criteria|Additional Eligibility|Country of Residence|Country of Citizenship/iu.test(label) ? 0 : 1;
  for (const section of all.sort((a, b) => priority(a.label) - priority(b.label))) {
    if (selected.some((entry) => entry.kind === section.kind && entry.label.toLowerCase() === section.label.toLowerCase() && entry.text === section.text)) continue;
    if (section.kind === "overview") {
      if (selected.some((entry) => entry.kind === "overview")) continue;
      const words = section.text.split(/\s+/u);
      selected.push({ ...section, text: words.length > 20 ? words.slice(0, 20).join(" ") + "…" : section.text });
    } else {
      selected.push(section);
    }
  }
  return selected;
}

export function sourceDetailValues(item: Pick<CollectionItem, "bodyText" | "sourceUrl" | "details">) {
  const sections = publicSourceDetails(item);
  const texts = (kind: SourceDetailSection["kind"]) => sections.filter((section) => section.kind === kind)
    .map((section) => `${section.label ? `${section.label}: ` : ""}${section.text}`);
  const facts = sourceFeeAndSupportFacts(sections);
  const eligibilityFacts = sourceEligibilityFacts(sections);
  return {
    sections, duration: texts("duration").join("\n") || null,
    cost: texts("cost").join("\n\n") || null, support: texts("support").join("\n\n") || null,
    requirements: texts("requirements"), eligibility: texts("eligibility"),
    overview: texts("overview").join("\n\n") || null,
    ...facts, ...eligibilityFacts, fundingType: sourceFundingType(sections),
    evidenceUrls: [...new Set(sections.map((section) => section.sourceUrl))],
  };
}
