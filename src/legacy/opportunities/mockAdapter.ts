/**
 * @deprecated Prototype-only compatibility for pages that still consume
 * src/data/mockData.ts. Production opportunity routes must not import this file.
 * Delete this module after the last mock opportunity consumer is migrated.
 */
import type { CostLevel, Opportunity, ResidencyCost } from "@/data/mockData";
import type { Locale } from "@/i18n/config";
import { getOpportunityCodeLabel } from "@/i18n/opportunities";
import type { OpportunityListItem } from "@/modules/opportunities/types";

const containsCjk = (value: string) => /[\u3400-\u9fff]/u.test(value);

const legacyCodes: Record<string, { group: "category" | "country" | "discipline" | "funding" | "language"; code: string }> = {
  中国: { group: "country", code: "CN" },
  日本: { group: "country", code: "JP" },
  澳大利亚: { group: "country", code: "AU" },
  德国: { group: "country", code: "DE" },
  法国: { group: "country", code: "FR" },
  英国: { group: "country", code: "GB" },
  美国: { group: "country", code: "US" },
  加拿大: { group: "country", code: "CA" },
  墨西哥: { group: "country", code: "MX" },
  葡萄牙: { group: "country", code: "PT" },
  研究型: { group: "category", code: "research" },
  生态自然型: { group: "category", code: "ecology" },
  技术实验型: { group: "category", code: "technology" },
  生产型: { group: "category", code: "production" },
  社区参与型: { group: "category", code: "community" },
  展览成果型: { group: "category", code: "exhibition" },
  影像: { group: "discipline", code: "film" },
  装置: { group: "discipline", code: "installation" },
  摄影: { group: "discipline", code: "photography" },
  写作: { group: "discipline", code: "literature" },
  绘画: { group: "discipline", code: "painting" },
  声音: { group: "discipline", code: "sound" },
  行为: { group: "discipline", code: "performance" },
  策展: { group: "discipline", code: "curatorial" },
  雕塑: { group: "discipline", code: "sculpture" },
  陶艺: { group: "discipline", code: "ceramics" },
  版画: { group: "discipline", code: "printmaking" },
  建筑: { group: "discipline", code: "architecture" },
  中文: { group: "language", code: "zh" },
  英文: { group: "language", code: "en" },
  日语: { group: "language", code: "ja" },
  法语: { group: "language", code: "fr" },
  全额资助: { group: "funding", code: "fully_funded" },
  部分资助: { group: "funding", code: "partially_funded" },
  自费: { group: "funding", code: "self_funded" },
};

const legacyVocabulary: Record<string, string> = {
  杭州: "Hangzhou",
  广州: "Guangzhou",
  重庆: "Chongqing",
  北京: "Beijing",
  上海: "Shanghai",
  成都: "Chengdu",
  深圳: "Shenzhen",
  香港: "Hong Kong",
  台北: "Taipei",
  首尔: "Seoul",
  东京: "Tokyo",
  京都: "Kyoto",
  大阪: "Osaka",
  柏林: "Berlin",
  巴黎: "Paris",
  伦敦: "London",
  里斯本: "Lisbon",
  无申请费: "No application fee",
  提供住宿: "Accommodation provided",
  提供工作室: "Studio provided",
  适合青年艺术家: "Suitable for emerging artists",
  接受国际申请者: "International applicants welcome",
};

function titleFromSlug(slug: string) {
  return slug
    .split("-")
    .filter((part) => !/^\d{4}$/u.test(part))
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function translateOpportunityTerm(value: string, locale: Locale, fallback = "Residency") {
  if (locale === "zh" || !containsCjk(value)) return value;
  const legacyCode = legacyCodes[value];
  if (legacyCode) return getOpportunityCodeLabel(legacyCode.group, legacyCode.code, locale);
  return legacyVocabulary[value] ?? fallback;
}

export function translateOpportunityRisk(value: string, locale: Locale) {
  if (locale === "zh" || !containsCjk(value)) return value;
  if (/住宿/u.test(value)) return "Accommodation details require review";
  if (/补贴/u.test(value)) return "Stipend details require review";
  if (/交通|机票/u.test(value)) return "Travel is self-funded";
  if (/英文/u.test(value)) return "English materials required";
  return "Additional conditions apply";
}

function translateCost(value: string, field: keyof ResidencyCost) {
  if (!containsCjk(value)) return value;
  if (/无申请费/u.test(value)) return "No application fee";
  if (/无项目费/u.test(value)) return "No programme fee";
  if (/住宿.*提供|提供.*住宿/u.test(value)) return "Accommodation provided";
  if (/工作室|工作位/u.test(value)) return "Workspace details available";
  if (/无生活补贴/u.test(value)) return "No living stipend";
  const fallback: Record<keyof ResidencyCost, string> = {
    applicationFee: "Application fee to be confirmed",
    programFee: "Programme fee to be confirmed",
    accommodation: "Accommodation to be confirmed",
    studio: "Workspace to be confirmed",
    stipend: "Stipend to be confirmed",
    travel: "Travel support to be confirmed",
    visa: "Visa requirements to be confirmed",
    insurance: "Insurance requirements to be confirmed",
    production: "Production support to be confirmed",
    publicRequirement: "Public requirements to be confirmed",
  };
  return fallback[field];
}

export function getLocalizedOpportunity(opportunity: Opportunity, locale: Locale): Opportunity {
  if (locale === "zh") return opportunity;
  const title = containsCjk(opportunity.title) ? titleFromSlug(opportunity.slug) : opportunity.title;
  const institution = containsCjk(opportunity.institution)
    ? titleFromSlug(opportunity.institutionSlug)
    : opportunity.institution;
  const country = translateOpportunityTerm(opportunity.country, locale, "International");
  const city = legacyVocabulary[opportunity.city] ?? opportunity.city;
  const category = translateOpportunityTerm(opportunity.category, locale, "Interdisciplinary");
  const disciplines = opportunity.disciplines.map((item) => translateOpportunityTerm(item, locale, "Interdisciplinary"));
  const costs = Object.fromEntries(
    Object.entries(opportunity.costs).map(([key, value]) => [key, translateCost(value, key as keyof ResidencyCost)]),
  ) as ResidencyCost;

  return {
    ...opportunity,
    title,
    institution,
    institutionCertification: "Prototype information",
    category,
    type: translateOpportunityTerm(opportunity.type, locale, category),
    country,
    city,
    location: `${country} / ${city}`,
    statusLabel: opportunity.status === "closing" ? `${opportunity.daysLeft} days left` : opportunity.status === "reviewing" ? "Reviewing" : "Open",
    duration: opportunity.duration.replace(/(\d+)\s*周/u, "$1 weeks").replace(/(\d+)\s*个月/u, "$1 months"),
    summary: `${title} is a prototype residency listing. Confirm all conditions with the host.`,
    description: `${title} is still backed by prototype data. It is retained only until this feature receives a real-data implementation gate.`,
    support: "Programme support must be confirmed with the host.",
    disciplines,
    tags: opportunity.tags.map((item) => translateOpportunityTerm(item, locale, "Residency")),
    trustTags: opportunity.trustTags.map((item) => translateOpportunityTerm(item, locale, "Prototype information")),
    riskTags: opportunity.riskTags.map((item) => translateOpportunityRisk(item, locale)),
    costLevel: translateOpportunityTerm(opportunity.costLevel, locale, "To be confirmed") as CostLevel,
    recommendation: "Prototype recommendation; not a production match.",
    fitReasons: ["Prototype-only matching information."],
    costs,
    languages: opportunity.languages.map((item) => translateOpportunityTerm(item, locale, "English")),
    careerStages: opportunity.careerStages,
    requirements: opportunity.requirements,
    timeline: opportunity.timeline,
    institutionIntro: "Prototype institution information.",
    pastCases: opportunity.pastCases,
    copyrightNote: opportunity.copyrightNote,
    visaNote: opportunity.visaNote,
  };
}

export function getOpportunitySearchText(opportunity: Opportunity, locale: Locale) {
  const localized = getLocalizedOpportunity(opportunity, locale);
  return [
    localized.title,
    localized.institution,
    localized.country,
    localized.city,
    localized.category,
    localized.summary,
    ...localized.disciplines,
  ].join(" ").toLowerCase();
}

export function mockOpportunityToListItem(opportunity: Opportunity, locale: Locale): OpportunityListItem {
  const localized = getLocalizedOpportunity(opportunity, locale);
  return {
    slug: opportunity.slug,
    title: localized.title,
    organizationSlug: opportunity.institutionSlug,
    organizationName: localized.institution,
    programSlug: opportunity.slug,
    programName: localized.title,
    summary: localized.summary,
    category: { code: "interdisciplinary", label: localized.category },
    region: { code: opportunity.region ?? "online", label: opportunity.region ?? "Prototype" },
    country: { code: opportunity.country, label: localized.country },
    countries: [{ code: opportunity.country, label: localized.country }],
    city: localized.city,
    mapLocation: null,
    location: localized.location,
    disciplines: localized.disciplines.map((label) => ({ code: label, label })),
    status: opportunity.status === "reviewing" ? "closed" : opportunity.status,
    statusLabel: localized.statusLabel,
    deadlineDisplay: opportunity.deadline,
    deadlineCompactDisplay: opportunity.deadline,
    deadlineRawText: opportunity.deadline,
    deadlinePrecision: "ambiguous",
    deadlineUncertaintyNote: locale === "en" ? "Prototype deadline" : "原型截止日期",
    conservativeCloseAt: null,
    duration: localized.duration,
    funding: { code: "unknown", label: localized.costLevel },
    applicationFee: {
      code: "unknown",
      label: localized.costs.applicationFee,
      amount: null,
      currency: null,
    },
    accommodation: { code: "unknown", label: localized.costs.accommodation },
    stipend: { code: "unknown", label: localized.costs.stipend },
    applicationLanguages: localized.languages.map((label) => ({ code: label, label })),
    acceptsInternational: opportunity.acceptsInternational,
    acceptsStudents: opportunity.acceptsStudents,
    suitableForEmergingArtists: opportunity.suitableForYoungArtists,
    featuredRank: null,
    applicationUrl: opportunity.sourceUrl ?? "#",
    sourceUrl: opportunity.sourceUrl ?? "#",
    sourceCheckedAt: "",
    sourceName: "Prototype",
    sourceCollectedAt: null,
    verificationStatus: null,
    searchText: getOpportunitySearchText(opportunity, locale),
  };
}
