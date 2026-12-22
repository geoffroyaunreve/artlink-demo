import { describe, expect, it } from "vitest";
import { facesGlobeCamera, pointOnGlobe } from "@/components/home/globeGeometry";
import { selectGlobeOpportunities, summarizeHomeCatalog } from "@/modules/opportunities/service";

const opportunities = [
  { slug: "rome", title: "罗马驻留", city: "罗马", country: { code: "IT", label: "意大利" }, category: { code: "production", label: "创作生产" }, mapLocation: { latitude: 41.89306, longitude: 12.48278 }, verificationStatus: "verified" as const },
  { slug: "unknown-site", title: "流动驻留", city: "", country: { code: "AU", label: "澳大利亚" }, category: { code: "research", label: "研究型" }, mapLocation: null, verificationStatus: "verified" as const },
];

describe("home globe data", () => {
  it("summarizes only the catalog opportunities supplied by the service", () => {
    const items = [
      { organizationSlug: "host-a", countries: [{ code: "IT", label: "Italy" }], accommodation: { code: "provided", label: "Provided" } },
      { organizationSlug: "host-a", countries: [{ code: "IT", label: "Italy" }], accommodation: { code: "unknown", label: "Unknown" } },
      { organizationSlug: "host-b", countries: [{ code: "DE", label: "Germany" }], accommodation: { code: "subsidized", label: "Subsidized" } },
    ];

    const now = new Date("2026-10-02T12:00:00.000Z");
    const publishedRows = [
      { published_at: "2026-09-30T23:59:59.000Z" },
      { published_at: "2026-10-01T00:00:00.000Z" },
      { published_at: "2026-10-02T11:00:00.000Z" },
      { published_at: "2026-11-01T00:00:00.000Z" },
    ];

    expect(summarizeHomeCatalog(items, publishedRows, now)).toEqual({
      opportunityCount: 3,
      organizationCount: 2,
      countryCount: 2,
      newThisMonthCount: 2,
    });
    expect(summarizeHomeCatalog([], [], now)).toEqual({
      opportunityCount: 0,
      organizationCount: 0,
      countryCount: 0,
      newThisMonthCount: 0,
    });
  });

  it("maps only located opportunities with localized detail links", () => {
    const chinese = selectGlobeOpportunities(opportunities, "zh");
    expect(chinese).toEqual([{
      slug: "rome", title: "罗马驻留", city: "罗马", country: "意大利", category: { code: "production", label: "创作生产" },
      latitude: 41.89306, longitude: 12.48278, href: "/opportunities/rome",
    }]);
    expect(selectGlobeOpportunities(opportunities.slice(1), "zh")).toEqual([]);

    const english = selectGlobeOpportunities([
      { ...opportunities[0], title: "Rome Residency", city: "Rome", country: { code: "IT", label: "Italy" }, category: { code: "production", label: "Production" } },
    ], "en");
    expect(english[0].href).toBe("/en/opportunities/rome");
    expect(english[0].title).toBe("Rome Residency");
    expect(english[0].country).toBe("Italy");
    expect(english[0].category).toEqual({ code: "production", label: "Production" });
  });

  it("projects opposite longitudes onto opposite hemispheres", () => {
    expect(pointOnGlobe(0, 0)).toEqual([1, 0, -0]);
    expect(facesGlobeCamera([0, 0, 1])).toBe(true);
    expect(facesGlobeCamera([0, 0, -1])).toBe(false);
  });

  it("shows both public tiers with reviewed city coordinates without guessing unknown or multiple locations", () => {
    expect(selectGlobeOpportunities([
      opportunities[0],
      { ...opportunities[0], slug: "source-only", verificationStatus: "source_listed" },
      { ...opportunities[0], slug: "prototype", verificationStatus: null },
      { ...opportunities[0], slug: "no-coordinates", mapLocation: null },
      { ...opportunities[0], slug: "no-city", city: "" },
      { ...opportunities[0], slug: "multiple-countries", country: { code: "multiple", label: "多国" } },
    ], "zh").map((item) => item.slug)).toEqual(["rome", "source-only"]);
  });

  it("does not cap the number of located opportunities", () => {
    const located = Array.from({ length: 80 }, (_, index) => ({ ...opportunities[0], slug: `located-${index}`,
      verificationStatus: "source_listed" as const }));
    expect(selectGlobeOpportunities(located, "en")).toHaveLength(80);
  });
});
