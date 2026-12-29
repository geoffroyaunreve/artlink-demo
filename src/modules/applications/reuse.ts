import type { ChecklistGroup } from "./requirements";
import type { ApplicationStep, Attachment, LinkChoice, Material } from "./types";

export const materialTypes = [
  { id: "portfolio", zh: "作品集", en: "Portfolio", pattern: /作品集|portfolio|work samples?/u },
  { id: "cv", zh: "个人简历", en: "CV", pattern: /简历|履历|\bcv\d*\b|r[ée]sum[ée]|curriculum vitae/u },
  { id: "bio", zh: "个人简介", en: "Biography", pattern: /个人简介|艺术家简介|\bbio(?:graphy)?\b/u },
  { id: "portrait", zh: "个人照片", en: "Portrait", pattern: /证件照|个人照|headshot|portrait/u },
  { id: "artist-statement", zh: "艺术家陈述", en: "Artist statement", pattern: /艺术家陈述|创作陈述|artist(?:ic)? statement/u },
  { id: "proposal", zh: "项目计划书", en: "Project proposal", pattern: /项目计划|计划书|驻留计划|项目提案|proposal|project plan/u },
  { id: "passport", zh: "护照资料页", en: "Passport", pattern: /护照|passport/u },
  { id: "visa", zh: "签证或居留许可", en: "Visa or residence permit", pattern: /签证|居留许可|\bvisa\b|residence permit/u },
  { id: "insurance", zh: "保险证明", en: "Proof of insurance", pattern: /保险|insurance/u },
];

export function detectMaterialType(name: string, itemId?: string) {
  if (itemId) return materialTypes.find(type => type.id === itemId)?.id ?? null;
  const stem = name.replace(/\.[^.]+$/, "").toLowerCase().replace(/[_-]+/g, " ");
  const matches = materialTypes.filter(type => type.pattern.test(stem));
  return matches.length === 1 ? matches[0].id : null;
}

// Files are newest first. An explicit project choice always wins over an automatic match.
export function resolveAttachments(
  groups: ChecklistGroup[], steps: ApplicationStep[], choices: LinkChoice[], materials: Material[],
): Attachment[] {
  const available = new Set(materials.map(file => file.id));
  const result: Attachment[] = [];
  for (const item of groups.flatMap(group => group.items)) {
    if (item.kind !== "file") continue;
    const chosen = choices.filter(row => row.item_id === item.id && available.has(row.material_id));
    if (chosen.length) {
      for (const row of chosen) {
        if (row.linked) result.push({ item_id: item.id, material_id: row.material_id });
      }
      continue;
    }
    if (steps.some(row => row.item_id === item.id)) continue;
    const match = materials.find(file => file.reusable && file.category === item.id);
    if (match) result.push({ item_id: item.id, material_id: match.id, auto: true });
  }
  return result;
}
