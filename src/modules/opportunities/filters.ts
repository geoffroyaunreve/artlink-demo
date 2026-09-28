import type { OpportunityFacets, OpportunityFilters, OpportunityListItem } from "@/modules/opportunities/types";

export const defaultOpportunityFilters: OpportunityFilters = {
  query: "",
  category: "all",
  region: "all",
  country: "all",
  funding: "all",
  noApplicationFee: false,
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
  return items.filter((item) => (
    (!query || normalize(item.searchText).includes(query))
    && (filters.category === "all" || item.category.code === filters.category)
    && (filters.region === "all" || item.region.code === filters.region)
    && (filters.country === "all" || item.country.code === filters.country)
    && (filters.funding === "all" || item.funding.code === filters.funding)
    && (!filters.noApplicationFee || item.applicationFee.code === "free")
    && (!filters.accommodationProvided || ["provided", "subsidized"].includes(item.accommodation.code))
    && (!filters.stipendProvided || item.stipend.code === "provided")
    && (!filters.acceptsStudents || item.acceptsStudents === true)
    && (!filters.acceptsInternational || item.acceptsInternational === true)
  ));
}

function uniqueLabels(items: Array<{ code: string; label: string }>) {
  return Array.from(new Map(items.map((item) => [item.code, item])).values())
    .sort((first, second) => first.label.localeCompare(second.label));
}

export function buildOpportunityFacets(items: OpportunityListItem[]): OpportunityFacets {
  return {
    categories: uniqueLabels(items.map((item) => item.category)),
    regions: uniqueLabels(items.map((item) => item.region)),
    countries: uniqueLabels(items.map((item) => item.country)),
    fundingTypes: uniqueLabels(items.map((item) => item.funding)),
  };
}
