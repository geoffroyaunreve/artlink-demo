import { applicationEvidence } from "@/modules/collection/details";
import { extractOpportunityContacts, withoutOpportunityContactLines } from "@/modules/collection/contacts";
import { publishedSourceFacts } from "@/modules/collection/feeFacts";
import { collectionItemSchema } from "@/modules/collection/schemas";
import type { SourceDetailSection } from "@/modules/collection/schemas";
import { sourceEligibilityFacts, sourceProgrammeLanguages, sourceRequiredSpokenLanguages } from "@/modules/collection/eligibilityFacts";
import { suggestDimensions } from "@/modules/collection/classify";
import type { Database } from "@/lib/supabase/database.types";
import type { Locale } from "@/i18n/config";
import { getOpportunityCodeLabel, getOpportunityUiCopy } from "@/i18n/opportunities";
import type { LocalizedLabel, OpportunityDetail, OpportunityListItem, OpportunityStatus } from "@/modules/opportunities/types";

type OrganizationRow = Database["public"]["Tables"]["organizations"]["Row"];
type ProgramRow = Database["public"]["Tables"]["residency_programs"]["Row"];
type OpportunityRow = Database["public"]["Tables"]["opportunities"]["Row"];

export type OpportunityCatalogRow = OpportunityRow & {
  residency_programs: ProgramRow & {
    organizations: OrganizationRow;
  };
};

const DAY_IN_MS = 24 * 60 * 60 * 1000;
const DATE_ONLY_CLOSING_OFFSET_MS = 16 * 60 * 60 * 1000;
const CLOSING_WINDOW_MS = 5 * DAY_IN_MS;

export function getConservativeCloseAt(row: Pick<OpportunityRow, "deadline_precision" | "deadline_at" | "deadline_date">) {
  if (row.deadline_precision === "not_applicable") return null;
  if (row.deadline_precision === "exact_timestamp") {
    return row.deadline_at ? new Date(row.deadline_at) : null;
  }
  if (!row.deadline_date) return null;

  // Date-only calls leave the open catalog at midnight in Beijing (UTC+8).
  // This is a visibility rule, never an asserted official deadline timestamp.
  return new Date(Date.parse(`${row.deadline_date}T00:00:00.000Z`) + DATE_ONLY_CLOSING_OFFSET_MS);
}

export function getOpportunityStatus(row: OpportunityCatalogRow, now: Date): OpportunityStatus {
  if (row.deadline_precision === "not_applicable") return "rolling";
  const closesAt = getConservativeCloseAt(row);
  if (!closesAt || now >= closesAt) return "closed";
  return closesAt.getTime() - now.getTime() <= CLOSING_WINDOW_MS ? "closing" : "open";
}

function localize(locale: Locale, zh: string | null, en: string | null, fallback = "") {
  return (locale === "en" ? en || zh : zh || en) || fallback;
}

function label(group: Parameters<typeof getOpportunityCodeLabel>[0], code: string, locale: Locale) {
  return { code, label: getOpportunityCodeLabel(group, code, locale) };
}

function sourceAwareLabel(group: Parameters<typeof getOpportunityCodeLabel>[0], code: string, locale: Locale, sourceListed: boolean) {
  return sourceListed && code === "unknown"
    ? { code, label: getOpportunityUiCopy(locale).notVerified } : label(group, code, locale);
}

function feeLabel(
  group: "applicationFee" | "programFee",
  code: string,
  amount: number | null,
  currency: string | null,
  locale: Locale,
  sourceListed = false,
) {
  const result = sourceAwareLabel(group, code, locale, sourceListed);
  if (sourceListed && code === "unknown") result.label = group === "applicationFee"
    ? getOpportunityUiCopy(locale).applicationFeeNotVerified : getOpportunityUiCopy(locale).programFeeNotVerified;
  return { ...result, amount, currency };
}

function catalogSourceFacts(row: OpportunityCatalogRow) {
  return row.verification_status === "source_listed"
    ? publishedSourceFacts(row.cost_details_en, row.support_details_en, row.source_url, row.requirements_en, row.eligibility_en) : null;
}
function catalogApplicationSections(row: OpportunityCatalogRow): SourceDetailSection[] {
  if (row.verification_status !== "source_listed") return [];
  const sections: SourceDetailSection[] = [
    ...(row.eligibility_en ?? []).map((text) => ({ kind: "eligibility" as const, text })),
    ...(row.requirements_en ?? []).map((text) => ({ kind: "requirements" as const, text })),
  ].map(({ kind, text }) => {
    const match = text.match(/^([^:\n]{1,100}):\s*([\s\S]+)$/u);
    return { kind, label: match?.[1] ?? "", text: match?.[2] ?? text, sourceUrl: row.source_url };
  });
  const context = [row.support_details_en, row.cost_details_en, ...(row.eligibility_en ?? []), ...(row.requirements_en ?? []), ...sections.map(({ text }) => text)].filter(Boolean).join("\n");
  for (const evidence of applicationEvidence(context, row.source_url)) {
    if (!sections.some((entry) => entry.kind === evidence.kind && entry.text.includes(evidence.text))) sections.push(evidence);
  }
  return sections;
}

function catalogFee(row: OpportunityCatalogRow, group: "applicationFee" | "programFee", locale: Locale, sourceFacts: ReturnType<typeof catalogSourceFacts>) {
  const prefix = group === "applicationFee" ? "application_fee" : "program_fee";
  const status = row[`${prefix}_status`];
  const amount = row[`${prefix}_amount`];
  const currency = row[`${prefix}_currency`];
  const sourceListed = row.verification_status === "source_listed";
  // Older source listings can contain precise amounts in their published notes.
  // Reuse the collection rule without replacing any reviewed structured value.
  let fee = feeLabel(group, status, amount, currency, locale, sourceListed);
  const extracted = sourceFacts?.[group];
  if (extracted && amount == null && currency == null && extracted.status !== "unknown"
    && (status === "unknown" || status === extracted.status && extracted.amount !== null)) {
    fee = feeLabel(group, extracted.status, extracted.amount, extracted.currency, locale, sourceListed);
  }
  if (group === "programFee" && sourceFacts?.mixedProgramFee && fee.amount === null && (fee.code === "unknown" || fee.code === "paid")) {
    fee = feeLabel(group, "mixed", null, null, locale, sourceListed);
  }
  if (group === "programFee" && fee.code === "paid" && fee.amount === null && sourceFacts?.programFeeTerms) {
    fee.label = `${fee.label} · ${sourceFacts.programFeeTerms}`;
  }
  return fee;
}

function deadlineUncertainty(row: OpportunityCatalogRow, locale: Locale) {
  const copy = getOpportunityUiCopy(locale);
  if (row.deadline_precision === "date_only") return row.verification_status === "source_listed" ? copy.sourceDateOnly : copy.deadlineDateOnly;
  if (row.deadline_precision === "ambiguous") return copy.deadlineAmbiguous;
  return null;
}

function focusedDiscipline(row: OpportunityCatalogRow, disciplines: LocalizedLabel[]) {
  if (disciplines.length !== 1) return null;
  const [discipline] = disciplines;
  if (["interdisciplinary", "visual-arts-design"].includes(discipline.code)) return null;
  if (row.verification_status === "verified") return discipline;

  const evidence = row.residency_programs.classification_evidence;
  if (evidence && typeof evidence === "object" && !Array.isArray(evidence)) {
    const parsed = collectionItemSchema.shape.suggestions.safeParse(evidence.suggestions);
    if (parsed.success && parsed.data.disciplines.some((entry) => entry.code === discipline.code && entry.method === "source_field")) {
      return discipline;
    }
  }

  const title = row.title_en ?? "";
  // General calls for artists and writers, for example, are not writing-specific.
  if (/\b(?:all (?:art forms|disciplines|media)|interdisciplinary|cross[- ]disciplinary|artists?['’]?\s+(?:and|&)\s|(?:and|&)\s+artists?\b)/iu.test(title)) return null;
  const titleDisciplines = suggestDimensions(title, []).disciplines;
  return titleDisciplines.length === 1 && titleDisciplines[0].code === discipline.code ? discipline : null;
}

function statusLabel(status: OpportunityStatus, locale: Locale) {
  const copy = getOpportunityUiCopy(locale);
  return copy[status];
}

function compactDeadline(row: OpportunityRow, locale: Locale) {
  const copy = getOpportunityUiCopy(locale);
  if (row.deadline_precision === "not_applicable") return copy.rolling;
  const exact = row.deadline_precision === "exact_timestamp";
  const date = exact ? row.deadline_at : row.deadline_date;
  if (!date || (exact && !row.deadline_timezone)) return row.deadline_raw_text;
  try {
    return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "zh-CN", {
      year: "numeric", month: locale === "en" ? "short" : "numeric", day: "numeric",
      timeZone: exact ? row.deadline_timezone! : "UTC",
    }).format(new Date(exact ? date : `${date}T00:00:00Z`));
  } catch {
    return row.deadline_raw_text;
  }
}

export function mapOpportunityListItem(
  row: OpportunityCatalogRow,
  locale: Locale,
  now: Date,
  sourceFacts = catalogSourceFacts(row),
  applicationSections = catalogApplicationSections(row),
): OpportunityListItem {
  const program = row.residency_programs;
  const organization = program.organizations;
  const copy = getOpportunityUiCopy(locale);
  const sourceListed = row.verification_status === "source_listed";
  const unknown = sourceListed ? copy.notVerified : copy.notStated;
  const eligibilityFacts = sourceEligibilityFacts(applicationSections);
  const applicationLanguages = row.application_languages.length ? row.application_languages : eligibilityFacts.applicationLanguages;
  const programmeLanguages = sourceProgrammeLanguages(applicationSections);
  const requiredSpokenLanguages = sourceRequiredSpokenLanguages(applicationSections);
  const countries = (row.destination_country_codes?.length
    ? row.destination_country_codes : program.country_code ? [program.country_code] : [])
    .map((code) => label("country", code, locale));
  const country = countries.length === 1 ? countries[0] : label("country", countries.length ? "multiple" : "unknown", locale);
  const city = localize(locale, program.city_zh ?? "", program.city_en ?? "");
  const status = getOpportunityStatus(row, now);
  const conservativeCloseAt = getConservativeCloseAt(row);
  const title = localize(locale, row.title_zh, row.title_en);
  const organizationName = localize(locale, organization.name_zh, organization.name_en);
  const programName = localize(locale, program.name_zh, program.name_en);
  const summary = sourceListed && row.source_summary_en
    ? row.source_summary_en : localize(locale, program.summary_zh, program.summary_en);
  const disciplineAliases: Record<string, string> = { sound: "music-sound", music: "music-sound", "performing-arts": "performance" };
  const disciplineLabels = [...new Set(program.discipline_codes.map((code) => disciplineAliases[code] ?? code))]
    .map((code) => label("discipline", code, locale));
  const evidence = program.classification_evidence;
  const categoryEvidence = evidence && typeof evidence === "object" && !Array.isArray(evidence)
    && (evidence.algorithmVersion === 2 || evidence.algorithmVersion === 3) ? collectionItemSchema.shape.suggestions.safeParse(evidence.suggestions) : null;
  const secondaryCategories = program.category_code && categoryEvidence?.success
    ? [...new Set(categoryEvidence.data.categories.filter(entry => entry.code !== program.category_code).map(entry => entry.code))]
        .map(code => label("category", code, locale)) : [];
  const accommodation = sourceAwareLabel("accommodation", row.accommodation_status === "unknown"
    ? sourceFacts?.accommodationOptional ? "optional" : sourceFacts?.accommodationStatus ?? "unknown"
    : row.accommodation_status, locale, sourceListed);
  if (accommodation.code === "provided" && sourceFacts?.accommodationCost) {
    accommodation.label = getOpportunityCodeLabel("accommodation", sourceFacts.accommodationCost, locale);
  }
  let funding: OpportunityListItem["funding"]["code"] = row.funding_type === "unknown" ? sourceFacts?.fundingType ?? "unknown" : row.funding_type;
  if (funding === "unknown") {
    if (sourceFacts?.mixedFunding) funding = "mixed";
    else if (sourceFacts?.scholarshipAvailable) funding = "scholarship_available";
  }
  const stipend = sourceAwareLabel("stipend", row.stipend_status === "unknown" ? sourceFacts?.stipendStatus ?? "unknown" : row.stipend_status, locale, sourceListed);
  if (stipend.code === "provided" && sourceFacts?.stipendAmount) {
    const { amount, currency } = sourceFacts.stipendAmount;
    stipend.label = `${stipend.label} · ${amount.toLocaleString(locale === "en" ? "en" : "zh-CN")} ${currency}`;
  }

  return {
    slug: row.slug,
    title,
    organizationSlug: organization.slug,
    organizationName,
    programSlug: program.slug,
    programName,
    summary,
    category: label("category", program.category_code ?? "unclassified", locale),
    secondaryCategories,
    region: label("region", program.region_code ?? "unknown", locale),
    country,
    countries,
    city,
    mapLocation: typeof program.map_latitude === "number" && typeof program.map_longitude === "number"
      ? { latitude: program.map_latitude, longitude: program.map_longitude }
      : null,
    location: city ? `${country.label} / ${city}` : countries.map((item) => item.label).join(" / ") || unknown,
    disciplines: disciplineLabels,
    focusedDiscipline: focusedDiscipline(row, disciplineLabels),
    status,
    statusLabel: statusLabel(status, locale),
    deadlineDisplay: row.deadline_raw_text,
    deadlineCompactDisplay: compactDeadline(row, locale),
    deadlineRawText: row.deadline_raw_text,
    deadlinePrecision: row.deadline_precision,
    deadlineUncertaintyNote: deadlineUncertainty(row, locale),
    conservativeCloseAt: conservativeCloseAt?.toISOString() ?? null,
    duration: localize(locale, row.duration_zh, row.duration_en, unknown),
    funding: sourceAwareLabel("funding", funding, locale, sourceListed),
    applicationFee: catalogFee(row, "applicationFee", locale, sourceFacts),
    accommodation,
    stipend,
    applicationLanguages: applicationLanguages.map((code) => label("language", code, locale)),
    programmeLanguages: programmeLanguages.map((code) => label("language", code, locale)),
    requiredSpokenLanguages: requiredSpokenLanguages.map((code) => label("language", code, locale)),
    acceptsInternational: row.accepts_international ?? eligibilityFacts.acceptsInternational,
    acceptsStudents: row.accepts_students ?? eligibilityFacts.acceptsStudents,
    suitableForEmergingArtists: row.suitable_for_emerging_artists ?? eligibilityFacts.suitableForEmergingArtists,
    featuredRank: row.featured_rank,
    applicationUrl: row.application_url,
    sourceUrl: row.source_url,
    sourceName: row.source_name,
    sourceCheckedAt: row.source_checked_at,
    sourceCollectedAt: row.source_collected_at,
    verificationStatus: sourceListed ? "source_listed" : "verified",
    searchText: [
      row.title_zh,
      row.title_en,
      organization.official_name,
      organization.name_zh,
      organization.name_en,
      program.name_zh,
      program.name_en,
      program.summary_zh,
      program.summary_en,
      program.city_zh,
      program.city_en,
      country.label,
      ...countries.map((item) => item.label),
      ...program.discipline_codes,
      ...disciplineLabels.map((item) => item.label),
    ].filter(Boolean).join(" ").toLowerCase(),
  };
}

export function mapOpportunityDetail(
  row: OpportunityCatalogRow,
  locale: Locale,
  now: Date,
): OpportunityDetail {
  const sourceFacts = catalogSourceFacts(row);
  const applicationSections = catalogApplicationSections(row);
  const item = mapOpportunityListItem(row, locale, now, sourceFacts, applicationSections);
  const eligibilityFacts = sourceEligibilityFacts(applicationSections);
  const applicationText = (kind: "requirements" | "eligibility") => {
    const original = kind === "requirements" ? row.requirements_en : row.eligibility_en;
    const translated = kind === "requirements" ? row.requirements_zh : row.eligibility_zh;
    const existing = locale === "en" || !translated.length ? original : translated;
    if (item.verificationStatus !== "source_listed") return existing;
    const supplemental = applicationSections.filter((section) => section.kind === kind && !section.label
      && !original.some((text) => text.includes(section.text))).map(({ text }) => text);
    return [...existing, ...supplemental];
  };
  const program = row.residency_programs;
  const organization = program.organizations;
  const copy = getOpportunityUiCopy(locale);
  const unknown = item.verificationStatus === "source_listed" ? copy.notVerified : copy.notStated;
  const studio = row.studio_status === "unknown" ? sourceFacts?.studioStatus ?? "unknown" : row.studio_status;
  const travel = row.travel_support_status === "unknown" ? sourceFacts?.travelSupportStatus ?? "unknown" : row.travel_support_status;
  const travelSupport = sourceAwareLabel("travelSupport", travel === "unknown" && sourceFacts?.localTravel ? "local"
    : travel === "not_provided" && sourceFacts?.localTravel ? "local_only"
    : travel === "unknown" && sourceFacts?.combinedTravelMaterial ? "combined" : travel, locale, item.verificationStatus === "source_listed");
  if (travelSupport.code === "partial" && sourceFacts?.travelAmount) {
    const { amount, currency } = sourceFacts.travelAmount;
    travelSupport.label = `${travelSupport.label} · ${copy.upTo} ${amount.toLocaleString(locale === "en" ? "en" : "zh-CN")} ${currency}`;
  }
  const contacts = extractOpportunityContacts([
    row.source_description_en, organization.description_en, organization.description_zh,
    program.description_en, program.description_zh, ...row.requirements_en, ...row.requirements_zh,
    row.support_details_en, row.support_details_zh, row.cost_details_en, row.cost_details_zh,
  ], row.source_url);

  return {
    ...item,
    description: item.verificationStatus === "source_listed" && row.source_description_en
      ? withoutOpportunityContactLines(row.source_description_en) : localize(locale, program.description_zh, program.description_en),
    organizationDescription: localize(locale, organization.description_zh, organization.description_en, unknown),
    contacts,
    organizationWebsiteUrl: organization.website_url,
    officialOrganizationName: organization.official_name,
    costDetails: localize(locale, row.cost_details_zh, row.cost_details_en, unknown),
    supportDetails: localize(locale, row.support_details_zh, row.support_details_en, unknown),
    requirements: applicationText("requirements"),
    eligibility: applicationText("eligibility"),
    internationalRestricted: item.acceptsInternational === null && eligibilityFacts.internationalRestricted,
    studentRestricted: item.acceptsStudents === null && eligibilityFacts.studentRestricted,
    emergingRestricted: item.suitableForEmergingArtists === null && eligibilityFacts.emergingRestricted,
    riskNotes: locale === "en" || !row.risk_notes_zh.length ? row.risk_notes_en
      : [...row.risk_notes_zh, ...row.risk_notes_en.filter(note => note.startsWith("Additional detail source (not independently verified): "))],
    deadlineNotes: locale === "en" ? row.deadline_notes_en : row.deadline_notes_zh,
    residencyStartOn: row.residency_start_on,
    residencyEndOn: row.residency_end_on,
    studio: sourceAwareLabel("studio", studio === "provided" && sourceFacts?.studioBoth ? "both" : studio, locale, item.verificationStatus === "source_listed"),
    travelSupport,
    programFee: catalogFee(row, "programFee", locale, sourceFacts),
  };
}
