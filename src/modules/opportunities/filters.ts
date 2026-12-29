import type { OpportunityFacets, OpportunityFilters, OpportunityListItem } from "@/modules/opportunities/types";

export const defaultOpportunityFilters: OpportunityFilters = {
  query: "",
  category: "all",
  discipline: "all",
  region: "all",
  country: "all",
  funding: "all",
  verification: "all",
  noApplicationFee: false,
  applicationFeeLimit: null,
  accommodationProvided: false,
  stipendProvided: false,
  acceptsStudents: false,
  acceptsInternational: false,
};

function normalize(value: string) {
  return value.trim().toLocaleLowerCase().replaceAll(/\s+/gu, " ");
}

export function filterOpportunities(items: OpportunityListItem[], filters: OpportunityFilters) {
  const query = normalize(filters.query);
  const limit = filters.applicationFeeLimit;
  return items.filter((item) => (
    (!query || normalize(item.searchText).includes(query))
    && (filters.category === "all" || item.category.code === filters.category
      || item.secondaryCategories?.some(category => category.code === filters.category))
    && (filters.discipline === "all" || item.disciplines.some((discipline) => discipline.code === filters.discipline))
    && (filters.region === "all" || item.region.code === filters.region)
    && (filters.country === "all" || item.countries.some((country) => country.code === filters.country))
    && (filters.funding === "all" || item.funding.code === filters.funding)
    && (filters.verification === "all" || item.verificationStatus === filters.verification)
    && (!filters.noApplicationFee || item.applicationFee.code === "free")
    && (!limit || item.applicationFee.code === "free" || (
      item.applicationFee.code === "paid" && item.applicationFee.currency === limit.currency
      && item.applicationFee.amount !== null && item.applicationFee.amount <= limit.amount
    ))
    && (!filters.accommodationProvided || ["provided", "subsidized"].includes(item.accommodation.code))
    && (!filters.stipendProvided || item.stipend.code === "provided")
    && (!filters.acceptsStudents || item.acceptsStudents === true)
    && (!filters.acceptsInternational || item.acceptsInternational === true)
  ));
}

function uniqueLabels(items: Array<{ code: string; label: string }>) {
  return Array.from(new Map(items.map((item) => [item.code, item])).values())
    // Stable identifiers avoid server/browser ICU differences in Chinese collation.
    .sort((first, second) => first.code < second.code ? -1 : first.code > second.code ? 1 : 0);
}

export function buildOpportunityFacets(items: OpportunityListItem[]): OpportunityFacets {
  return {
    categories: uniqueLabels(items.flatMap(item => [item.category, ...(item.secondaryCategories ?? [])])),
    disciplines: uniqueLabels(items.flatMap((item) => item.disciplines)),
    regions: uniqueLabels(items.map((item) => item.region)),
    countries: uniqueLabels(items.flatMap((item) => item.countries)),
    fundingTypes: uniqueLabels(items.map((item) => item.funding)),
  };
}
