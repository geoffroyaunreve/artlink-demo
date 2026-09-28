import { describe, expect, it } from "vitest";
import {
  getConservativeCloseAt,
  mapOpportunityListItem,
  type OpportunityCatalogRow,
} from "@/modules/opportunities/mapper";

describe("conservative deadline closing", () => {
  it("keeps a date-only or ambiguous deadline visible until the date ends in UTC-12", () => {
    const closeAt = getConservativeCloseAt({
      deadline_precision: "date_only",
      deadline_at: null,
      deadline_date: "2026-10-15",
    });

    expect(closeAt?.toISOString()).toBe("2026-10-16T12:00:00.000Z");
  });

  it("selects bilingual database content in the mapper and preserves raw deadline text", () => {
    const row = {
      slug: "real-opportunity",
      title_zh: "真实机会",
      title_en: "Real opportunity",
      deadline_precision: "exact_timestamp",
      deadline_at: "2026-10-01T05:59:00Z",
      deadline_date: null,
      deadline_raw_text: "September 30, 2026 (11:59 PM Central Mexico Time)",
      duration_zh: "四周",
      duration_en: "Four weeks",
      funding_type: "unknown",
      application_fee_status: "unknown",
      accommodation_status: "provided",
      stipend_status: "unknown",
      application_languages: ["en"],
      accepts_international: null,
      accepts_students: null,
      suitable_for_emerging_artists: true,
      featured_rank: 1,
      application_url: "https://example.org/apply",
      source_url: "https://example.org/source",
      source_checked_at: "2026-09-02",
      residency_programs: {
        slug: "real-program",
        name_zh: "真实项目",
        name_en: "Real program",
        summary_zh: "中文摘要",
        summary_en: "English summary",
        category_code: "ecology",
        region_code: "north_america",
        country_code: "MX",
        city_zh: "塔帕尔帕",
        city_en: "Tapalpa",
        discipline_codes: ["sculpture"],
        organizations: {
          slug: "real-host",
          official_name: "Real Host",
          name_zh: "真实机构",
          name_en: "Real Host",
        },
      },
    } as unknown as OpportunityCatalogRow;

    const chinese = mapOpportunityListItem(row, "zh", new Date("2026-09-02T00:00:00Z"));
    const english = mapOpportunityListItem(row, "en", new Date("2026-09-02T00:00:00Z"));

    expect(chinese.title).toBe("真实机会");
    expect(english.title).toBe("Real opportunity");
    expect(english.deadlineDisplay).toBe(row.deadline_raw_text);
  });
});
