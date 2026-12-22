import { localizeHref, type Locale } from "@/i18n/config";
import { mapOpportunityDetail, mapOpportunityListItem, type OpportunityCatalogRow } from "@/modules/opportunities/mapper";
import { findPublishedOpportunityRowBySlug, findPublishedOpportunityRows } from "@/modules/opportunities/repository";
import type {
  CatalogSummary,
  GlobeOpportunity,
  HomeCatalogStats,
  OpportunityListItem,
} from "@/modules/opportunities/types";

function compareOpportunities(first: OpportunityListItem, second: OpportunityListItem) {
  const firstRank = first.featuredRank ?? Number.MAX_SAFE_INTEGER;
  const secondRank = second.featuredRank ?? Number.MAX_SAFE_INTEGER;
  if (firstRank !== secondRank) return firstRank - secondRank;

  if (first.conservativeCloseAt && second.conservativeCloseAt) {
    return first.conservativeCloseAt.localeCompare(second.conservativeCloseAt);
  }
  if (first.conservativeCloseAt) return -1;
  if (second.conservativeCloseAt) return 1;
  return first.title.localeCompare(second.title);
}

function selectActiveOpportunities(rows: OpportunityCatalogRow[], locale: Locale, now: Date) {
  return rows
    .filter((row) => !row.application_open_at || new Date(row.application_open_at) <= now)
    .map((row) => mapOpportunityListItem(row, locale, now))
    .filter((item) => item.status !== "closed")
    .sort(compareOpportunities);
}

export async function listPublishedOpportunities(locale: Locale, now = new Date()) {
  return selectActiveOpportunities(await findPublishedOpportunityRows(), locale, now);
}

export async function getPublishedOpportunityBySlug(slug: string, locale: Locale, now = new Date()) {
  const row = await findPublishedOpportunityRowBySlug(slug);
  return row && (!row.application_open_at || new Date(row.application_open_at) <= now)
    ? mapOpportunityDetail(row, locale, now) : null;
}

export async function getFeaturedOpportunities(locale: Locale, limit = 4, now = new Date()) {
  const opportunities = await listPublishedOpportunities(locale, now);
  return opportunities.filter((item) => item.featuredRank !== null).slice(0, limit);
}

export async function getCatalogSummary(locale: Locale, now = new Date()): Promise<CatalogSummary> {
  const opportunities = await listPublishedOpportunities(locale, now);
  const checkedDates = opportunities.flatMap((item) => item.sourceCheckedAt ? [item.sourceCheckedAt] : []).sort();
  return {
    opportunityCount: opportunities.length,
    organizationCount: new Set(opportunities.map((item) => item.organizationSlug)).size,
    latestSourceCheckedAt: checkedDates.at(-1) ?? null,
  };
}

export function selectGlobeOpportunities(
  opportunities: Pick<OpportunityListItem, "slug" | "title" | "city" | "country" | "category" | "mapLocation" | "verificationStatus">[],
  locale: Locale,
): GlobeOpportunity[] {
  return opportunities.flatMap((item) => ["verified", "source_listed"].includes(item.verificationStatus ?? "")
    && item.mapLocation && item.city && item.country.code !== "multiple" && item.country.code !== "unknown"
    ? [{
      slug: item.slug,
      title: item.title,
      city: item.city,
      href: localizeHref(`/opportunities/${item.slug}`, locale),
      country: item.country.label,
      category: item.category,
      ...item.mapLocation,
    }]
    : []);
}

export function summarizeHomeCatalog(
  opportunities: Pick<OpportunityListItem, "organizationSlug" | "countries" | "accommodation">[],
  publishedRows: Pick<OpportunityCatalogRow, "published_at">[],
  now: Date,
): HomeCatalogStats {
  const monthStart = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1);
  const nextMonthStart = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1);
  return {
    opportunityCount: opportunities.length,
    organizationCount: new Set(opportunities.map((item) => item.organizationSlug)).size,
    countryCount: new Set(opportunities.flatMap((item) => item.countries.map((country) => country.code))).size,
    newThisMonthCount: publishedRows.filter((row) => {
      const publishedAt = row.published_at ? Date.parse(row.published_at) : null;
      return publishedAt !== null && publishedAt >= monthStart && publishedAt < nextMonthStart;
    }).length,
  };
}

export async function getHomeCatalogData(locale: Locale, now = new Date()) {
  const rows = await findPublishedOpportunityRows();
  const opportunities = selectActiveOpportunities(rows, locale, now);

  return {
    featuredResidencies: opportunities.filter((item) => item.featuredRank !== null).slice(0, 4),
    globe: selectGlobeOpportunities(opportunities, locale),
    stats: summarizeHomeCatalog(opportunities, rows, now),
  };
}
