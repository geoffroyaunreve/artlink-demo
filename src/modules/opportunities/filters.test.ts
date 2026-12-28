import { describe, expect, it } from "vitest";
import {
  buildOpportunityFacets,
  defaultOpportunityFilters,
  filterOpportunities,
} from "@/modules/opportunities/filters";
import type { OpportunityListItem } from "@/modules/opportunities/types";

const baseOpportunity: OpportunityListItem = {
  slug: "verified-residency",
  title: "Verified Residency",
  organizationSlug: "verified-host",
  organizationName: "Verified Host",
  programSlug: "verified-program",
  programName: "Verified Program",
  summary: "A verified residency",
  category: { code: "ecology", label: "Ecology & nature" },
  region: { code: "north_america", label: "North America" },
  country: { code: "MX", label: "Mexico" },
  countries: [{ code: "MX", label: "Mexico" }],
  city: "Tapalpa",
  mapLocation: null,
  location: "Mexico / Tapalpa",
  disciplines: [{ code: "sculpture", label: "Sculpture" }],
  status: "open",
  statusLabel: "Open",
  deadlineDisplay: "September 30, 2026",
  deadlineCompactDisplay: "30 Sept 2026",
  deadlineRawText: "September 30, 2026",
  deadlinePrecision: "date_only",
  deadlineUncertaintyNote: "Date only",
  conservativeCloseAt: "2026-10-01T12:00:00.000Z",
  duration: "4 weeks",
  funding: { code: "unknown", label: "Not stated" },
  applicationFee: { code: "free", label: "No application fee", amount: null, currency: null },
  accommodation: { code: "provided", label: "Accommodation provided" },
  stipend: { code: "unknown", label: "Not stated" },
  applicationLanguages: [{ code: "en", label: "English" }],
  acceptsInternational: true,
  acceptsStudents: false,
  suitableForEmergingArtists: true,
  featuredRank: null,
  applicationUrl: "https://example.org/apply",
  sourceUrl: "https://example.org/source",
  sourceCheckedAt: "2026-09-02",
  sourceName: "Official source",
  sourceCollectedAt: null,
  verificationStatus: "verified",
  searchText: "verified residency host mexico tapalpa sculpture",
};

describe("opportunity filters", () => {
  it("includes published secondary categories without changing the primary category or duplicating results", () => {
    const multi = { ...baseOpportunity, secondaryCategories: [{ code: "research", label: "Research" }] };
    expect(filterOpportunities([multi], { ...defaultOpportunityFilters, category: "research" })).toEqual([multi]);
    expect(filterOpportunities([multi], { ...defaultOpportunityFilters, category: "ecology" })).toEqual([multi]);
    expect(filterOpportunities([multi], { ...defaultOpportunityFilters, category: "unclassified" })).toEqual([]);
    expect(buildOpportunityFacets([multi]).categories.map(item => item.code)).toEqual(["ecology", "research"]);
  });
  it("combines the independent discipline and programme-type dimensions", () => {
    const multi = { ...baseOpportunity, disciplines: [{ code: "painting", label: "Painting" }, { code: "photography", label: "Photography" }] };
    expect(filterOpportunities([multi], { ...defaultOpportunityFilters, category: "ecology", discipline: "photography" })).toHaveLength(1);
    expect(filterOpportunities([multi], { ...defaultOpportunityFilters, category: "research", discipline: "photography" })).toHaveLength(0);
    expect(filterOpportunities([multi], { ...defaultOpportunityFilters, discipline: "dance" })).toHaveLength(0);
    expect(buildOpportunityFacets([multi, multi]).disciplines.map((item) => item.code).sort()).toEqual(["painting", "photography"]);
  });
  it("combines search, region and practical-condition filters", () => {
    const filters = {
      ...defaultOpportunityFilters,
      query: "sculpture",
      region: "north_america" as const,
      noApplicationFee: true,
      accommodationProvided: true,
      acceptsInternational: true,
    };

    expect(filterOpportunities([baseOpportunity], filters)).toHaveLength(1);
    expect(filterOpportunities([baseOpportunity], { ...filters, acceptsStudents: true })).toHaveLength(0);
  });

  it("includes free applications and known fees within the selected currency and cap", () => {
    const paid = (amount: number | null, currency: string | null) => ({
      ...baseOpportunity, applicationFee: { code: "paid", label: "Fee", amount, currency },
    });
    const within = paid(12.49, "EUR");
    const boundary = paid(12.5, "EUR");
    const items = [
      baseOpportunity, within, boundary, paid(12.51, "EUR"), paid(1, "USD"), paid(null, null),
      { ...baseOpportunity, applicationFee: { ...baseOpportunity.applicationFee, code: "unknown" } },
    ];
    const filters = { ...defaultOpportunityFilters, applicationFeeLimit: { amount: 12.5, currency: "EUR" } };
    expect(filterOpportunities(items, filters)).toEqual([baseOpportunity, within, boundary]);
    expect(filterOpportunities(items, { ...filters, country: "JP" })).toEqual([]);
    expect(filterOpportunities(items, defaultOpportunityFilters)).toEqual(items);
  });

  it("filters by catalog codes and builds unique facets", () => {
    const fundedAsianOpportunity: OpportunityListItem = {
      ...baseOpportunity,
      slug: "funded-asian-residency",
      category: { code: "interdisciplinary", label: "Interdisciplinary" },
      region: { code: "asia", label: "Asia" },
      country: { code: "SG", label: "Singapore" },
      countries: [{ code: "SG", label: "Singapore" }],
      funding: { code: "fully_funded", label: "Fully funded" },
      searchText: "singapore interdisciplinary residency",
    };

    const results = filterOpportunities([baseOpportunity, fundedAsianOpportunity], {
      ...defaultOpportunityFilters,
      query: "singapore",
      category: "interdisciplinary",
      region: "asia",
      country: "SG",
      funding: "fully_funded",
    });
    const facets = buildOpportunityFacets([baseOpportunity, fundedAsianOpportunity]);

    expect(results.map((item) => item.slug)).toEqual(["funded-asian-residency"]);
    expect(facets.regions.map((item) => item.code).sort()).toEqual(["asia", "north_america"]);
    expect(facets.countries.map((item) => item.code).sort()).toEqual(["MX", "SG"]);
  });

  it("matches any destination once and filters by verification tier", () => {
    const multi = { ...baseOpportunity, verificationStatus: "source_listed" as const,
      countries: [{ code: "IT", label: "Italy" }, { code: "FR", label: "France" }] };
    expect(filterOpportunities([multi], { ...defaultOpportunityFilters, country: "FR", verification: "source_listed" })).toHaveLength(1);
    expect(filterOpportunities([multi], { ...defaultOpportunityFilters, verification: "verified" })).toHaveLength(0);
    expect(buildOpportunityFacets([multi]).countries).toHaveLength(2);
  });
});
