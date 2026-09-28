import type { Locale } from "@/i18n/config";
import { mapOpportunityDetail, mapOpportunityListItem } from "@/modules/opportunities/mapper";
import { findPublishedOpportunityRowBySlug, findPublishedOpportunityRows } from "@/modules/opportunities/repository";
import type { CatalogSummary, OpportunityListItem } from "@/modules/opportunities/types";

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

export async function listPublishedOpportunities(locale: Locale, now = new Date()) {
  const rows = await findPublishedOpportunityRows();
  return rows
    .filter((row) => !row.application_open_at || new Date(row.application_open_at) <= now)
    .map((row) => mapOpportunityListItem(row, locale, now))
    .filter((item) => item.status !== "closed")
    .sort(compareOpportunities);
}

export async function getPublishedOpportunityBySlug(slug: string, locale: Locale, now = new Date()) {
  const row = await findPublishedOpportunityRowBySlug(slug);
  return row ? mapOpportunityDetail(row, locale, now) : null;
}

export async function getFeaturedOpportunities(locale: Locale, limit = 4, now = new Date()) {
  const opportunities = await listPublishedOpportunities(locale, now);
  return opportunities.filter((item) => item.featuredRank !== null).slice(0, limit);
}

export async function getCatalogSummary(locale: Locale, now = new Date()): Promise<CatalogSummary> {
  const opportunities = await listPublishedOpportunities(locale, now);
  const checkedDates = opportunities.map((item) => item.sourceCheckedAt).sort();
  return {
    opportunityCount: opportunities.length,
    organizationCount: new Set(opportunities.map((item) => item.organizationSlug)).size,
    latestSourceCheckedAt: checkedDates.at(-1) ?? null,
  };
}
