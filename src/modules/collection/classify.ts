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
  ["technology", /\b(?:AI|digital (?:art|media|technolog\w*)|new media|artificial intelligence|creative coding|robotics)\b/iu],
  ["ecology", /\b(?:ecolog(?:y|ical)|environmental|climate|nature art|land art)\b/iu],
  ["community", /\b(?:community[- ](?:engagement|engaged|based|arts?)|social practice)\b/iu],
  ["exhibition", /\b(?:exhibition[- ](?:led|based|residenc\w*)|curatorial residenc\w*)\b/iu],
  ["production", /\b(?:(?:open )?studio residenc\w*|production residenc\w*|artist[- ]in[- ]production)\b/iu],
  ["interdisciplinary", /\b(?:interdisciplinary|cross[- ]disciplinary)\b/iu],
];

const bodyCategories: Array<[CategoryCode, RegExp]> = [
  ["research", /\b(?:research[- ](?:based|led|focused)|(?:dedicated to|focus(?:es|ed)? on) (?:artistic )?research)\b/iu],
  ["technology", /\b(?:focus(?:es|ed)? on|dedicated to|explor(?:e|es|ing)|experiment(?:ing|s)? with).{0,90}\b(?:artificial intelligence|digital art|creative coding|robotics|new media|art and (?:science|technology))\b|\b(?:artificial intelligence|new media|art[- ]and[- ]technology) residenc\w*\b/iu],
  ["ecology", /\b(?:ecological art|environmental art|climate (?:change|justice)|land art|nature art|(?:explor\w*|focus\w*|engag\w*) (?:with |on )?(?:ecology|environmental issues))\b/iu],
  ["community", /\b(?:socially engaged (?:art|practice)|social practice|community[- ]engaged|participatory art|collaborat\w* with (?:the )?local communit\w*)\b/iu],
  ["exhibition", /\b(?:exhibition[- ]led|culminat\w* in (?:a |an )?(?:solo |public |final )?exhibition|(?:required|mandatory) (?:final )?exhibition)\b/iu],
  ["production", /\b(?:(?:develop|produce|create) (?:a |their |your |new |own )*(?:body of work|artwork|work)|(?:work on|focus on|develop) (?:their |your |own |personal |individual )(?:artistic |creative )?(?:projects?|practice|work)|(?:time|space|opportunity) (?:and (?:time|space) )?(?:to|for) (?:artists to )?(?:create|develop|produce|make) (?:a |their |your |new |own |personal |artistic |creative )*(?:artwork|work|projects?|practice|art)|dedicated (?:studio|creative) time|focus(?:ed)? on (?:art[- ]making|creative production))\b/iu],
  ["interdisciplinary", /\b(?:interdisciplinary|cross[- ]disciplinary) (?:collaboration|exchange|practice|residenc\w*)\b/iu],
];

function negated(text: string) {
  return /\b(?:not|no|without|neither|excluded|ineligible)\b/iu.test(text);
}

export function selectSuggestedCategory(categories: CollectionItem["suggestions"]["categories"]): CategoryCode | null {
  for (const method of ["source_field", "title_rule", "body_rule"] as const) {
    const codes = [...new Set(categories.filter((item) => item.method === method).map((item) => item.code))];
    if (codes.length) return codes.length === 1 ? codes[0] : null;
  }
  return null;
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
  const overviews = sourceUrl ? extractSourceDetails(bodyText, sourceUrl).filter((section) => section.kind === "overview") : [];
  const categoryBody = overviews.length ? overviews.map((section) => section.text).join("\n") : bodyText;
  for (const sentence of categoryBody.split(/(?<=[.!?;\n])\s+/u)) {
    if (negated(sentence)) continue;
    if (!/\b(?:disciplines?|art genres|eligibility|open to|welcomes?|accepts?)\b/iu.test(sentence)) for (const [code, pattern] of bodyCategories) {
      const match = sentence.match(pattern);
      if (match && !categories.some((item) => item.code === code)) {
        categories.push({ code, evidence: match[0], method: "body_rule" });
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
