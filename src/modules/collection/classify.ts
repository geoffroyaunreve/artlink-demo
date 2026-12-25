import type { CollectionItem } from "@/modules/collection/schemas";
import type { CategoryCode } from "@/modules/opportunities/types";
import { extractSourceDetails } from "@/modules/collection/details";

const disciplineFields: Record<string, string> = {
  Architecture: "architecture",
  "Digital / New Media": "digital-art",
  Film: "film",
  Literature: "literature",
  "Cross-disciplinary": "interdisciplinary",
  "Visual Arts & Design": "visual-arts-design",
  "Performing Arts": "performance",
  Acting: "performance",
  Theater: "performance",
  Theatre: "performance",
  Choreography: "dance",
  Dance: "dance",
  "Music & Sound": "music-sound",
  "Cultural Heritage": "cultural-heritage",
  "Visual Arts": "visual-arts-design",
  Photography: "photography",
  Writing: "literature",
  "Literary Arts": "literature",
  "Creative Writing": "literature",
  "Literary Nonfiction": "literature",
  Fiction: "literature",
  Poetry: "literature",
  "Interdisciplinary Arts": "interdisciplinary",
  "Installation Arts": "installation",
  Sculpture: "sculpture",
  Performance: "performance",
  Painting: "painting",
  Printmaking: "printmaking",
  "New Media": "digital-art",
  "Digital Media": "digital-art",
  "Electronic Arts": "digital-art",
  "Sound Art": "music-sound",
  "Music Composition": "music-sound",
  "Visual arts/ Fine arts": "visual-arts-design",
  "Film / Video": "film",
};

const titleDisciplines: Array<[string, RegExp]> = [
  ["painting", /\b(?:paintings?|painters?)\b/iu],
  ["photography", /\bphotograph(?:y|ic|ers?)\b/iu],
  ["ceramics", /\bceramics?\b/iu],
  ["printmaking", /\bprintmaking\b/iu],
  ["dance", /\b(?:dance|dancers?|choreograph\w*)\b/iu],
  ["music-sound", /\b(?:music|musicians?|sound(?: art)?)\b/iu],
  ["literature", /\b(?:literature|literary|writing|writers?|poetry|poets?)\b/iu],
  ["performance", /\b(?:performance|performing arts|theat(?:re|er))\b/iu],
  ["film", /\b(?:film|filmmakers?|video|moving image)\b/iu],
  ["sculpture", /\b(?:sculpture|sculptors?)\b/iu],
  ["installation", /\binstallation(?: art)?\b/iu],
  ["digital-art", /\b(?:digital art|new media|creative coding)\b/iu],
  ["architecture", /\b(?:architecture|architects?)\b/iu],
];

const titleCategories: Array<[CategoryCode, RegExp]> = [
  ["research", /\bresearch\b/iu],
  ["technology", /\b(?:AI|digital (?:art|media|technolog\w*)|new media|artificial intelligence|creative coding|robotics|(?:glass casting|glaze developing|coil building) (?:technique |residency)|learn [^:;.!?]{0,50}traditional [^:;.!?]{0,40}(?:techniques?|kintsugi|mounting|repair)|kintsugi residency[^:;.!?]{0,10}(?:–|:)\s*[^.!?]{0,40}traditional kintsugi)\b/iu],
  ["ecology", /\b(?:ecolog(?:y|ical|ic)|environmental|climate|forest stewardship|nature art|land art)\b/iu],
  ["community", /\b(?:community[- ](?:engagement|engaged|based|arts?)|social practice)\b/iu],
  ["exhibition", /\b(?:exhibition[- ](?:led|based|residenc\w*)|curatorial residenc\w*|premiere at [^:;.!?]{1,60}festival)\b/iu],
  ["production", /\b(?:(?:open )?studio residenc\w*|production residenc\w*|artist[- ]in[- ]production|self[- ](?:directed|led|guided) residenc\w*|(?:writing|writers?[’']?)[ -]+(?:residenc(?:y|ies)|retreats?))\b/iu],
  ["interdisciplinary", /\b(?:inter[- ]?disciplinary|multi[- ]?disciplinary|cross[- ]disciplinary)\b/iu],
];

// A stated purpose outranks an activity included in a broader programme.
// Keep the actual matched phrase for review and secondary-category filtering.
const bodyCategories: Array<[CategoryCode, "purpose" | "activity", RegExp]> = [
  ["research", "purpose", /\b(?:research[- ](?:based|led|focused) residency|(?:artistic |living )?research residency|(?:dedicated to|focus(?:es|ed)? on|aims? to support) (?:on-site |independent |artistic )?research|(?:research|fieldwork) (?:is|forms) (?:at )?the (?:core|heart|focus)|(?:residency|program(?:me)?) (?:is|offers a space) for (?:artistic |creative )?research)\b/iu],
  ["research", "activity", /\b(?:artistic research|research and experimentation|research and\/or creation|field research|space (?:and time )?to (?:think, )?research)\b/iu],
  ["technology", "purpose", /\b(?:focus(?:es|ed)? on|dedicated to|explor(?:e|es|ing)|experiment(?:ing|s)? with).{0,80}\b(?:artificial intelligence|digital art|creative coding|robotics|new media|art and (?:science|technology))\b|\b(?:artificial intelligence|new media|art[- ]and[- ]technology) residenc\w*\b|\b(?:learn|master|introduc\w* (?:participants|artists) to) (?:the )?(?:specific|traditional|foundational|specializ\w+|fundamental) (?:[^.!?;]{0,45} )?(?:techniques?|processes of [a-z-]+)|\b(?:material experimentation|glaze development|coil building in clay|kiln-cast glass sculpture|fundamentals of brushwork)\b/iu],
  ["technology", "activity", /\b(?:technical experimentation|experimentation, research and learning new techniques|test (?:new )?(?:materials|processes)|experiment with (?:new |different )?materials|working with a wide range of techniques)\b/iu],
  ["ecology", "purpose", /\b(?:ecological art|environmental art|climate (?:change|justice)|land art|fire ecology|forest stewardship|(?:explor\w*|focus\w*|engag\w*) (?:with |on )?(?:ecology|environmental issues)|(?:using|working with) reclaimed materials from [^.!?]{0,65}waste|(?:work|art) celebrates the natural history|intersection of creativity, nature, science, and conservation)\b/iu],
  ["community", "purpose", /\b(?:socially engaged (?:art|practice)|social practice residency|community[- ](?:engaged|based|focused) (?:art|practice|residency)|participatory art|collaborat\w* with (?:the )?local communit\w*|(?:artists|residents) (?:connect|work|collaborate) with (?:local |the )?(?:students|community members|residents) [^.!?]{0,65}(?:shared|creative|artistic) activities|(?:aims? to|designed to) (?:foster|promote|support) community engagement)\b/iu],
  ["community", "activity", /\b(?:community[- ]building|community engagement|engage with (?:the |our )?community|public participation|shared creative activities|community collaboration)\b/iu],
  ["exhibition", "purpose", /\b(?:exhibition[- ]led|premiere (?:their|the|new) (?:work|production) at [^.!?]{0,45}festival|(?:required|mandatory) (?:final )?(?:exhibition|public presentation)|(?:residency|program(?:me)?) (?:is designed to|aims? to) present[^.!?]{0,60}(?:work|exhibition)|(?:commissioned|permanent) (?:public |outdoor )?(?:artworks?|sculptures?)|create site-specific projects for (?:our |the )?galleries)\b/iu],
  ["exhibition", "activity", /\b(?:culminat\w* in|(?:session|residency|program(?:me)?) ends with) (?:a |an )?(?:solo |group |public |final )?(?:exhibition|presentation|performance|festival)|\b(?:present|showcase) (?:their |the )?(?:completed|finished|new) works? (?:to the public|in an exhibition)\b/iu],
  ["production", "purpose", /\b(?:self[- ](?:directed|led|guided) (?:international |artist |artistic )?(?:residenc\w*|program(?:me)?|work|environment)|(?:dedicated |independent |focused )studio (?:time|work|practice)|(?:provide|offers?|gives?) [^.!?]{0,55}time and space [^.!?]{0,90}(?:devote to|focus on) (?:their |your |own )?(?:creative |artistic )?(?:work|practices?)|(?:working|work) independently within (?:a |the )?(?:studio|collaborative environment)|(?:complete ongoing projects|advance their artistic practice)|(?:goal|aim|purpose) of (?:the )?residency is to provide (?:time and space|space and time) [^.!?]{0,80}(?:creative (?:work|practice)|artistic (?:work|practice))|(?:aims? to promote|focus(?:es|ed)? on) (?:the )?(?:exploration and )?(?:artistic |creative )?production|(?:time|space) (?:and (?:time|space) )?(?:to|for) (?:artists (?:to )?|visual artists and writers to )?(?:create|develop|produce|make|work on|focus on|devote to|write) (?:a |their |your |new |own |personal |artistic |creative )*(?:artwork|work|projects?|practice|art|writing)|residency (?:is|exists) to support (?:sustained, )?self-directed work)\b/iu],
  ["production", "activity", /\b(?:(?:develop(?:ing)?|produce|create|making) (?:a |their |your |new |own |original )*(?:body of work|artworks?|works?|artistic practice|creative practice|creative projects?|new ideas)|(?:work on|focus on|develop) (?:their |your |own |personal |individual )(?:artistic |creative )?(?:projects?|practice|work)|development of (?:new|individual artistic) work|(?:time|space) (?:and (?:time|space) )?(?:in which |to )?(?:to )?(?:work|create|write)\b|\b(?:time and space|space and time) to (?:think, )?research, and make new artwork|(?:creative process|art[- ]making|creative production|period of production|retreat for production and experimentation|(?:quietness|space) in which to create|(?:time and space|space and time) in which to work|(?:time|space) [^.!?]{0,40}to complete a new project|(?:allows?|allowing) (?:them|artists|residents) to focus on their (?:artistic |creative )?work|(?:reside|live) and work [^.!?]{0,45}on their own initiative|develop ambitious (?:new )?(?:works?|projects?)|develop\w* their creative skills|(?:supportive|focused) environment for creative work|creative work and reflection|space for inspiration and creation|develop their craft|pursue ambitious new work|bring a project you want to begin))\b/iu],
  ["production", "purpose", /\b(?:develop (?:ambitious |new |a series of )?bodies of work|providing time and space in which to work without disturbance|(?:time|space) [^.!?;]{0,75}to focus on their work without interruptions|(?:resources|support) and guidance necessary for the (?:optimal )?development of their projects|(?:you|artists|residents) (?:work|are working) on (?:yours|your own projects|their own projects)|(?:artists|residents) (?:determine|choose) how (?:best )?to use their time|(?:you, as the creative,|you|the creative),? (?:determine|choose) how best to use your time|(?:space|time) for focused,? uninterrupted work|focused (?:creative|artistic) work or retreat|time (?:is their own,? )?to focus on their art practice|(?:time|space) (?:and space )?(?:necessary )?to develop, plan, revise and reflect upon your idea|(?:studio|workshop) residency dedicated to the creation of new works|(?:program(?:me)?|residency) is set by the applicant|develop\w* their creative skills)\b/iu],
  ["production", "activity", /\b(?:advancing their creative practice|deepen their relationship with their work|develop their creative skills|(?:live, create|live and create) and spend time with other artists|(?:opportunity|time and space) to live and work|achieve (?:a|at least one) (?:book|art-book) project|artists? to (?:complete|develop) a new project|focus entirely on their creative practice)\b/iu],
  ["community", "purpose", /\b(?:artists|residents) (?:will )?spend [^.!?]{0,45}working with (?:students|community members|local residents) [^.!?]{0,80}(?:shared|creative|artistic) activities\b/iu],
  ["interdisciplinary", "purpose", /\b(?:inter[- ]?disciplinary|multi[- ]?disciplinary|cross[- ]disciplinary), (?:tuition-free,? )?(?:residency|program(?:me)?)\b/iu],
  ["interdisciplinary", "purpose", /\b(?:inter[- ]?disciplinary|multi[- ]?disciplinary|cross[- ]disciplinary) (?:collaboration|exchange|(?:art |artist |artistic )?residency|residencies|integration)|\b(?:program(?:me)?|residency) is (?:explicitly )?(?:inter[- ]?disciplinary|multi[- ]?disciplinary|cross[- ]disciplinary)\b/iu],
  ["interdisciplinary", "activity", /\b(?:inter[- ]?disciplinary|cross[- ]disciplinary) (?:artistic )?(?:projects?|practices?|exchanges?)\b/iu],
];

function categoryDescription(bodyText: string, sourceUrl?: string) {
  const body = bodyText.split(/\b(?:Post navigation|Search current open calls)\b/u)[0];
  if (sourceUrl?.startsWith("https://artistcommunities.org/")) {
    return body.split(/\b(?:Deadline\s+(?:[A-Z][a-z]+\s+\d|\d)|Url\/web link to application|Residency Eligibility|Residency Length|Additional Eligibility Information)\b/u)[0];
  }
  if (sourceUrl?.startsWith("https://resartis.org/")) {
    return body.split(/\b(?:Duration of residency|Disciplines, work equipment and assistance|Fees and support|Application information)\b/u)[0];
  }
  if (sourceUrl?.startsWith("https://opportunities.wearecreativewest.org/")) {
    const summary = body.split("Opportunity Summary").at(-1)!.split(/\b(?:Application Requirements|Eligibility|Legal Agreement)\b/u)[0];
    const general = body.match(/\bGeneral Information\s+([\s\S]*?)(?=Application Requirements|Eligibility|Legal Agreement|$)/u)?.[1];
    return [summary, general].filter(Boolean).join("\n");
  }
  if (sourceUrl?.startsWith("https://air-j.info/")) {
    return (body.split(/\bDescription\b/u)[1] ?? "").split(/\b(?:Application Guidelines|Application information|Contact Information)\b/u)[0];
  }
  const overviews = sourceUrl ? extractSourceDetails(body, sourceUrl).filter(section => section.kind === "overview") : [];
  return overviews.length ? overviews.map(section => section.text).join("\n") : body;
}

function negated(text: string) {
  return /\b(?:not|no|without|neither|excluded|ineligible)\b/iu.test(text);
}

export function selectSuggestedCategory(categories: CollectionItem["suggestions"]["categories"]): CategoryCode | null {
  const codesFor = (items: CollectionItem["suggestions"]["categories"]) => [...new Set(items.map(item => item.code))];
  const source = codesFor(categories.filter(item => item.method === "source_field"));
  if (source.length) return source.length === 1 ? source[0] : null;
  const titles = codesFor(categories.filter(item => item.method === "title_rule"));
  const purposes = codesFor(categories.filter(item => item.method === "body_rule" && item.strength === "purpose"));
  const activities = codesFor(categories.filter(item => item.method === "body_rule" && item.strength !== "purpose"));
  const specialist = (codes: CategoryCode[]) => codes.filter(code => code !== "production" && code !== "interdisciplinary");

  const titleSpecialists = specialist(titles);
  if (titleSpecialists.length) return titleSpecialists.length === 1 ? titleSpecialists[0] : null;
  const purposeSpecialists = specialist(purposes);
  if (purposeSpecialists.length) return purposeSpecialists.length === 1 ? purposeSpecialists[0] : null;
  const explicit = [...new Set([...titles, ...purposes])];
  if (explicit.includes("interdisciplinary")) return "interdisciplinary";
  if (explicit.includes("production")) return "production";
  // A generic workshop, a chance to exhibit, or community-building alone
  // does not establish the primary purpose. Creation is a valid fallback
  // only when the source actually describes creative work.
  if (activities.includes("production") && !activities.includes("research")) return "production";
  return activities.length === 1 && activities[0] === "research"
    && categories.some(item => item.code === "research" && !/research and\/or creation|research and experimentation/iu.test(item.evidence)) ? "research" : null;
}

export function suggestDimensions(title: string, sourceDisciplines: string[], bodyText = "", sourceCategories: string[] = [], sourceUrl?: string): CollectionItem["suggestions"] {
  const fields = new Map(Object.entries(disciplineFields).map(([key, value]) => [key.toLowerCase(), value]));
  const disciplines: CollectionItem["suggestions"]["disciplines"] = sourceDisciplines.flatMap((label) => (
    fields.has(label.trim().toLowerCase()) ? [{ code: fields.get(label.trim().toLowerCase())!, evidence: label, method: "source_field" as const }] : []
  ));
  for (const [code, pattern] of titleDisciplines) {
    const evidence = title.match(pattern)?.[0];
    if (evidence && !negated(title) && !disciplines.some((item) => item.code === code)) {
      disciplines.push({ code, evidence, method: "title_rule" });
    }
  }
  const categories: CollectionItem["suggestions"]["categories"] = [];
  const categoryFields: Record<string, CategoryCode> = {
    research: "research", "technology & experimentation": "technology", "ecology & nature": "ecology",
    "community engagement": "community", "exhibition-led": "exhibition", production: "production", interdisciplinary: "interdisciplinary",
  };
  for (const label of sourceCategories) {
    const code = categoryFields[label.trim().toLowerCase()];
    if (code) categories.push({ code, evidence: label, method: "source_field" });
  }
  for (const [code, pattern] of titleCategories) {
    const evidence = title.match(pattern)?.[0];
    if (code === "production" && /\bartists?[’']? and writers?\b/iu.test(title)) continue;
    if (evidence && !negated(title)) categories.push({ code, evidence, method: "title_rule" });
  }
  for (const sentence of bodyText.split(/(?<=[.!?;\n])\s+/u)) {
    if (negated(sentence)) continue;
    if (/\b(?:disciplines?|art forms?|creative fields?|open to|welcomes?|accepts?|artists? working (?:in|with)|for (?:painters?|writers?|dancers?|musicians?))\b/iu.test(sentence)) {
      for (const [code, pattern] of titleDisciplines) {
        const evidence = sentence.match(pattern)?.[0];
        if (evidence && !disciplines.some((item) => item.code === code)) disciplines.push({ code, evidence, method: "body_rule" });
      }
    }
  }
  const categoryBody = categoryDescription(bodyText, sourceUrl);
  // Explicit project deliverables can occur in the application instructions.
  // Scope these to the current call, excluding navigation and unrelated opportunities.
  const applicationBody = bodyText.split(/\b(?:Post navigation|Search current open calls)\b/u)[0];
  const deliverable = applicationBody.match(/\b(?:(?:the )?(?:special )?format is for artists to achieve a (?:book|art-book)(?: or an Art-book)? project|(?:expect|require) residents [^.!?;]{0,65}achieve at least one (?:book|art-book)|(?:you|artists|residents)(?:, as the creative,)? (?:determine|choose) how best to use (?:your|their) time)\b/iu)?.[0];
  const requiredWorkPlan = sourceUrl?.startsWith("https://opportunities.wearecreativewest.org/")
    ? applicationBody.match(/\bsuccessfully execute their work plan in the time given\b/iu)?.[0] : undefined;
  const productionEvidence = deliverable ?? requiredWorkPlan;
  if (productionEvidence && !categories.some(item => item.code === "production" && item.method === "body_rule" && item.strength === "purpose")) {
    categories.push({ code: "production", evidence: productionEvidence, method: "body_rule", strength: "purpose" });
  }
  for (const sentence of categoryBody.split(/(?<=[.!?;\n])\s+|,\s+(?:and |but |while )?(?=(?:the |this |our )?(?:residency|program(?:me)?|organization|artists|residents)\b)/iu)) {
    // Drop generic applicant lists without losing an independently stated programme goal.
    if (negated(sentence.replace(/\bwithout (?:disturbance|interruptions|distractions)\b/giu, "")) || /^(?:open to|welcomes?|accepts?)\b/iu.test(sentence.trim())) continue;
    if (/\b(?:art genres|eligible applicant types|eligibility criteria)\b/iu.test(sentence)) continue;
    if (/\b(?:open to|welcomes?|accepts?)\b/iu.test(sentence) && !/\b(?:program(?:me)?|residency) is set by the applicant\b/iu.test(sentence)) continue;
    for (const [code, strength, pattern] of bodyCategories) {
      const match = sentence.match(pattern);
      if (match && !categories.some(item => item.code === code && (item.method !== "body_rule" || item.strength === "purpose" || item.strength === strength))) {
        categories.push({ code, evidence: match[0], method: "body_rule", strength });
      }
    }
  }
  return { disciplines: [...new Map(disciplines.map((item) => [item.code, item])).values()], categories };
}

export function collectionReviewFlags(item: Pick<CollectionItem, "title" | "sourceCategories" | "deadline" | "officialLinkCandidates">) {
  const flags = ["official_verification_required", "bilingual_content_required"];
  if (!item.officialLinkCandidates.length) flags.push("official_link_missing");
  if (!item.deadline?.date) flags.push("deadline_needs_review");
  if (!item.sourceCategories.includes("Residencies")) flags.push("residency_type_needs_review");
  if (/\b(?:residency hosts|host organisations|host organizations)\b/iu.test(item.title)) {
    flags.push("host_call_not_artist_application");
  }
  return flags;
}
