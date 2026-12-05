import type { Database } from "@/lib/supabase/database.types";
import type { Locale } from "@/i18n/config";
import { getOpportunityCodeLabel, getOpportunityUiCopy } from "@/i18n/opportunities";
import type { OpportunityDetail, OpportunityListItem, OpportunityStatus } from "@/modules/opportunities/types";

type OrganizationRow = Database["public"]["Tables"]["organizations"]["Row"];
type ProgramRow = Database["public"]["Tables"]["residency_programs"]["Row"];
type OpportunityRow = Database["public"]["Tables"]["opportunities"]["Row"];

export type OpportunityCatalogRow = OpportunityRow & {
  residency_programs: ProgramRow & {
    organizations: OrganizationRow;
  };
};

const DAY_IN_MS = 24 * 60 * 60 * 1000;
const CONSERVATIVE_DATE_ONLY_OFFSET_MS = 36 * 60 * 60 * 1000;
const CLOSING_WINDOW_MS = 14 * DAY_IN_MS;

export function getConservativeCloseAt(row: Pick<OpportunityRow, "deadline_precision" | "deadline_at" | "deadline_date">) {
  if (row.deadline_precision === "not_applicable") return null;
  if (row.deadline_precision === "exact_timestamp") {
    return row.deadline_at ? new Date(row.deadline_at) : null;
  }
  if (!row.deadline_date) return null;

  // A date-only deadline stays open until that calendar day has ended even in
  // UTC-12, the world's latest civil time zone. This is a catalog visibility
  // rule, never presented as an official deadline timestamp.
  return new Date(Date.parse(`${row.deadline_date}T00:00:00.000Z`) + CONSERVATIVE_DATE_ONLY_OFFSET_MS);
}

export function getOpportunityStatus(row: OpportunityCatalogRow, now: Date): OpportunityStatus {
  if (row.deadline_precision === "not_applicable") return "rolling";
  const closesAt = getConservativeCloseAt(row);
  if (!closesAt || now >= closesAt) return "closed";
  return closesAt.getTime() - now.getTime() <= CLOSING_WINDOW_MS ? "closing" : "open";
}

function localize(locale: Locale, zh: string, en: string) {
  return locale === "en" ? en : zh;
}

function label(group: Parameters<typeof getOpportunityCodeLabel>[0], code: string, locale: Locale) {
  return { code, label: getOpportunityCodeLabel(group, code, locale) };
}

function feeLabel(
  group: "applicationFee" | "programFee",
  code: string,
  amount: number | null,
  currency: string | null,
  locale: Locale,
) {
  return { ...label(group, code, locale), amount, currency };
}

function deadlineUncertainty(row: OpportunityCatalogRow, locale: Locale) {
  const copy = getOpportunityUiCopy(locale);
  if (row.deadline_precision === "date_only") return copy.deadlineDateOnly;
  if (row.deadline_precision === "ambiguous") return copy.deadlineAmbiguous;
  return null;
}

function statusLabel(status: OpportunityStatus, locale: Locale) {
  const copy = getOpportunityUiCopy(locale);
  return copy[status];
}

export function mapOpportunityListItem(
  row: OpportunityCatalogRow,
  locale: Locale,
  now: Date,
): OpportunityListItem {
  const program = row.residency_programs;
  const organization = program.organizations;
  const country = label("country", program.country_code, locale);
  const city = localize(locale, program.city_zh ?? "", program.city_en ?? "");
  const status = getOpportunityStatus(row, now);
  const conservativeCloseAt = getConservativeCloseAt(row);
  const title = localize(locale, row.title_zh, row.title_en);
  const organizationName = localize(locale, organization.name_zh, organization.name_en);
  const programName = localize(locale, program.name_zh, program.name_en);
  const summary = localize(locale, program.summary_zh, program.summary_en);
  const disciplineLabels = program.discipline_codes.map((code) => label("discipline", code, locale));

  return {
    slug: row.slug,
    title,
    organizationSlug: organization.slug,
    organizationName,
    programSlug: program.slug,
    programName,
    summary,
    category: label("category", program.category_code, locale),
    region: label("region", program.region_code, locale),
    country,
    city,
    mapLocation: typeof program.map_latitude === "number" && typeof program.map_longitude === "number"
      ? { latitude: program.map_latitude, longitude: program.map_longitude }
      : null,
    location: city ? `${country.label} / ${city}` : country.label,
    disciplines: disciplineLabels,
    status,
    statusLabel: statusLabel(status, locale),
    deadlineDisplay: row.deadline_raw_text,
    deadlineRawText: row.deadline_raw_text,
    deadlinePrecision: row.deadline_precision,
    deadlineUncertaintyNote: deadlineUncertainty(row, locale),
    conservativeCloseAt: conservativeCloseAt?.toISOString() ?? null,
    duration: localize(locale, row.duration_zh, row.duration_en),
    funding: label("funding", row.funding_type, locale),
    applicationFee: feeLabel(
      "applicationFee",
      row.application_fee_status,
      row.application_fee_amount,
      row.application_fee_currency,
      locale,
    ),
    accommodation: label("accommodation", row.accommodation_status, locale),
    stipend: label("stipend", row.stipend_status, locale),
    applicationLanguages: row.application_languages.map((code) => label("language", code, locale)),
    acceptsInternational: row.accepts_international,
    acceptsStudents: row.accepts_students,
    suitableForEmergingArtists: row.suitable_for_emerging_artists,
    featuredRank: row.featured_rank,
    applicationUrl: row.application_url,
    sourceUrl: row.source_url,
    sourceCheckedAt: row.source_checked_at,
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
  const item = mapOpportunityListItem(row, locale, now);
  const program = row.residency_programs;
  const organization = program.organizations;

  return {
    ...item,
    description: localize(locale, program.description_zh, program.description_en),
    organizationDescription: localize(locale, organization.description_zh, organization.description_en),
    organizationWebsiteUrl: organization.website_url,
    officialOrganizationName: organization.official_name,
    costDetails: localize(locale, row.cost_details_zh, row.cost_details_en),
    supportDetails: localize(locale, row.support_details_zh, row.support_details_en),
    requirements: locale === "en" ? row.requirements_en : row.requirements_zh,
    eligibility: locale === "en" ? row.eligibility_en : row.eligibility_zh,
    riskNotes: locale === "en" ? row.risk_notes_en : row.risk_notes_zh,
    deadlineNotes: locale === "en" ? row.deadline_notes_en : row.deadline_notes_zh,
    residencyStartOn: row.residency_start_on,
    residencyEndOn: row.residency_end_on,
    studio: label("studio", row.studio_status, locale),
    travelSupport: label("travelSupport", row.travel_support_status, locale),
    programFee: feeLabel(
      "programFee",
      row.program_fee_status,
      row.program_fee_amount,
      row.program_fee_currency,
      locale,
    ),
  };
}
