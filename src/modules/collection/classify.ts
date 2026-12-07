import type { CollectionItem } from "@/modules/collection/schemas";
import type { CategoryCode } from "@/modules/opportunities/types";

const disciplineFields: Record<string, string> = {
  Architecture: "architecture",
  "Digital / New Media": "digital-art",
  Film: "film",
  Literature: "literature",
  "Cross-disciplinary": "interdisciplinary",
  "Visual Arts & Design": "visual-arts-design",
  "Performing Arts": "performing-arts",
  "Music & Sound": "music-sound",
  "Cultural Heritage": "cultural-heritage",
  "Visual Arts": "visual-arts-design",
  Photography: "photography",
  Writing: "literature",
  "Literary Arts": "literature",
  "Interdisciplinary Arts": "interdisciplinary",
  "Installation Arts": "installation",
  Sculpture: "sculpture",
  Performance: "performance",
  Painting: "painting",
  Printmaking: "printmaking",
  "New Media": "digital-art",
  "Visual arts/ Fine arts": "visual-arts-design",
  "Film / Video": "film",
};

const titleDisciplines: Array<[string, RegExp]> = [
  ["photography", /\bphotograph(?:y|ic|ers?)\b/iu],
  ["ceramics", /\bceramics?\b/iu],
  ["printmaking", /\bprintmaking\b/iu],
  ["dance", /\bdance\b/iu],
  ["sound", /\bsound\b/iu],
];

const titleCategories: Array<[CategoryCode, RegExp]> = [
  ["research", /\bresearch\b/iu],
  ["technology", /\b(?:AI|digital|new media)\b/u],
  ["ecology", /\b(?:ecolog(?:y|ical)|environmental|climate)\b/iu],
  ["community", /\b(?:community|social practice)\b/iu],
];

export function suggestDimensions(title: string, sourceDisciplines: string[]): CollectionItem["suggestions"] {
  const disciplines: CollectionItem["suggestions"]["disciplines"] = sourceDisciplines.flatMap((label) => (
    disciplineFields[label] ? [{ code: disciplineFields[label], evidence: label, method: "source_field" as const }] : []
  ));
  for (const [code, pattern] of titleDisciplines) {
    const evidence = title.match(pattern)?.[0];
    if (evidence && !disciplines.some((item) => item.code === code)) {
      disciplines.push({ code, evidence, method: "title_rule" });
    }
  }
  return {
    disciplines,
    categories: titleCategories.flatMap(([code, pattern]) => {
      const evidence = title.match(pattern)?.[0];
      return evidence ? [{ code, evidence, method: "title_rule" as const }] : [];
    }),
  };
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
