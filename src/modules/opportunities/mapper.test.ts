import { describe, expect, it } from "vitest";
import {
  getConservativeCloseAt,
  getOpportunityStatus,
  mapOpportunityDetail,
  mapOpportunityListItem,
  type OpportunityCatalogRow,
} from "@/modules/opportunities/mapper";

describe("catalog deadline closing", () => {
  it("closes date-only calls at the end of their Beijing calendar date", () => {
    const closeAt = getConservativeCloseAt({
      deadline_precision: "date_only",
      deadline_at: null,
      deadline_date: "2026-10-15",
    });

    expect(closeAt?.toISOString()).toBe("2026-10-15T16:00:00.000Z");
    expect(getConservativeCloseAt({ deadline_precision: "ambiguous", deadline_at: null, deadline_date: "2026-10-15" }))
      .toEqual(closeAt);
    expect(getConservativeCloseAt({ deadline_precision: "exact_timestamp", deadline_at: "2026-10-16T05:00:00Z", deadline_date: null })?.toISOString())
      .toBe("2026-10-16T05:00:00.000Z");
    const row = { deadline_precision: "date_only", deadline_at: null, deadline_date: "2026-10-15" } as OpportunityCatalogRow;
    expect(getOpportunityStatus(row, new Date("2026-10-10T15:59:59Z"))).toBe("open");
    expect(getOpportunityStatus(row, new Date("2026-10-10T16:00:00Z"))).toBe("closing");
    expect(getOpportunityStatus(row, new Date("2026-10-15T15:59:59Z"))).toBe("closing");
    expect(getOpportunityStatus(row, new Date("2026-10-15T16:00:00Z"))).toBe("closed");
  });

  it("selects bilingual database content in the mapper and preserves raw deadline text", () => {
    const row = {
      slug: "real-opportunity",
      title_zh: "真实机会",
      title_en: "Real opportunity",
      deadline_precision: "exact_timestamp",
      deadline_at: "2026-10-01T05:59:00Z",
      deadline_timezone: "America/Mexico_City",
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
    expect(english.deadlineCompactDisplay).toBe("30 Sept 2026");
    expect(chinese.deadlineCompactDisplay).toBe("2026/9/30");
    expect(mapOpportunityListItem({ ...row, deadline_precision: "date_only", deadline_date: "2026-10-15", deadline_at: null }, "en", new Date("2026-09-02")).deadlineCompactDisplay).toBe("15 Oct 2026");

    const detailRow = { ...row, requirements_zh: [], requirements_en: ["Portfolio"],
      eligibility_zh: [], eligibility_en: ["Artists aged 18 or over"],
      risk_notes_zh: [], risk_notes_en: ["Check the source"], deadline_notes_zh: null, deadline_notes_en: null,
      studio_status: "unknown", travel_support_status: "unknown", program_fee_status: "unknown" } as OpportunityCatalogRow;
    const detail = mapOpportunityDetail(detailRow, "zh", new Date("2026-09-02T00:00:00Z"));
    expect(detail.requirements).toEqual(["Portfolio"]);
    expect(detail.eligibility).toEqual(["Artists aged 18 or over"]);
    expect(detail.riskNotes).toEqual(["Check the source"]);
    expect(detail.contacts).toEqual({ emails: [], phones: [] });
    const sourceRow = {
      ...detailRow,
      verification_status: "source_listed",
      application_fee_status: "free",
      application_fee_amount: null,
      application_fee_currency: null,
      program_fee_status: "paid",
      program_fee_amount: null,
      program_fee_currency: null,
      support_details_en: "Artist Stipend: 0 US Dollar (USD)\n\nStudios/Special Equipment: Shared Studios",
      cost_details_en: "Residency Fees: 3240 US Dollar (USD)\n\nApplication Fee: 0 US Dollar (USD)\n\nFee Details: The total program fee is USD 3,240. Enrollment fee of USD 360…",
      source_description_en: "A source summary.\n\nContact email: Apply+2027@residencystudio.art\n\nContact phone: +1 (212) 555-0142",
      requirements_en: ["Contact apply+2027@residencystudio.art for questions.", "Platform technical support: support@example.org"],
    } as OpportunityCatalogRow;
    const sourceDetail = mapOpportunityDetail(sourceRow, "zh", new Date("2026-09-02T00:00:00Z"));
    expect(sourceDetail.programFee).toMatchObject({ code: "paid", amount: 3240, currency: "USD" });
    expect(sourceDetail.applicationFee).toMatchObject({ code: "free", amount: 0, currency: "USD" });
    expect(sourceDetail.stipend.code).toBe("not_provided");
    expect(sourceDetail.studio.code).toBe("shared");
    expect(sourceDetail.contacts).toEqual({ emails: ["Apply+2027@residencystudio.art"], phones: ["+1 (212) 555-0142"] });
    expect(sourceDetail.description).toBe("A source summary.");
    expect(mapOpportunityDetail({ ...sourceRow, program_fee_amount: 500, program_fee_currency: "EUR" }, "en", new Date()).programFee)
      .toMatchObject({ amount: 500, currency: "EUR" });
    expect(mapOpportunityDetail({ ...sourceRow, program_fee_status: "free" }, "en", new Date()).programFee.amount).toBeNull();
    expect(mapOpportunityDetail({ ...sourceRow, verification_status: "verified" }, "en", new Date()).programFee.amount).toBeNull();
    expect(mapOpportunityDetail({ ...sourceRow, cost_details_en: "Residency Fees: 3240 USD per month…" }, "en", new Date()).programFee.amount).toBeNull();

    const withSourceFacts = { ...sourceRow, source_url: "https://artistcommunities.org/directory/open-calls/example",
      accommodation_status: "unknown" as const, application_languages: [],
      support_details_en: "Type of Housing: Private bedroom in a shared housing facility on campus",
      eligibility_en: ["Languages: English Spanish Other"], requirements_en: [] };
    const housing = mapOpportunityListItem(withSourceFacts, "zh", new Date());
    expect(housing.accommodation.code).toBe("provided");
    expect(housing.applicationLanguages).toEqual([]);
    expect(housing.programmeLanguages?.map((item) => item.code)).toEqual(["en", "es"]);
    expect(mapOpportunityDetail({ ...withSourceFacts, requirements_en: ["Applicants must submit all materials in French."] }, "en", new Date()).applicationLanguages)
      .toEqual([{ code: "fr", label: "French" }]);
    expect(mapOpportunityListItem({ ...withSourceFacts, accommodation_status: "self_arranged", application_languages: ["de"] }, "en", new Date()))
      .toMatchObject({ accommodation: { code: "self_arranged" }, applicationLanguages: [{ code: "de" }] });
    const refined = mapOpportunityDetail({ ...withSourceFacts, funding_type: "unknown", travel_support_status: "unknown", stipend_status: "unknown", studio_status: "unknown",
      cost_details_en: "Fees and support: The residency fee is €30 per day. The fee includes accommodation. Applicants can apply for a scholarship. Artists are responsible for their own travel. The host covers local transportation.",
      support_details_en: "Artist Stipend: 500 Euro (EUR)\n\nStudios/Special Equipment: Private Studios Shared Studios",
      application_fee_status: "unknown", eligibility_en: ["Working knowledge of English is required."] }, "zh", new Date());
    expect(refined.funding.code).toBe("scholarship_available");
    expect(refined.accommodation).toEqual({ code: "provided", label: "住宿含在项目费内" });
    expect(refined.studio.code).toBe("both");
    expect(refined.stipend.label).toContain("500 EUR");
    expect(refined.travelSupport.code).toBe("local_only");
    expect(refined.requiredSpokenLanguages?.map((item) => item.code)).toEqual(["en"]);

    const recovered = mapOpportunityDetail({ ...withSourceFacts, accepts_international: null, accepts_students: null, suitable_for_emerging_artists: null,
      support_details_en: "Disciplines, work equipment and assistance: The call is open internationally to artists at all career stages. Submit a portfolio and CV.",
      eligibility_en: ["Students who are enrolled in an undergraduate degree program are not eligible."], requirements_en: [],
      cost_details_en: "Residency Fees: Participation is free of charge for selected artists. A contribution ranging from €280 to €380 applies for other residencies.",
      program_fee_status: "paid", program_fee_amount: null, funding_type: "unknown" }, "zh", new Date());
    expect(recovered).toMatchObject({ acceptsInternational: true, acceptsStudents: null, studentRestricted: true,
      suitableForEmergingArtists: true, programFee: { code: "mixed" }, funding: { code: "mixed" } });
    expect(recovered.requirements).toContain("Submit a portfolio and CV.");
    expect(recovered.eligibility.join(" ")).toContain("open internationally");

    const pending = mapOpportunityListItem({ ...row, residency_programs: {
      ...row.residency_programs, category_code: null, discipline_codes: ["sound", "music-sound"],
    } }, "zh", new Date("2026-09-02T00:00:00Z"));
    expect(pending.category).toEqual({ code: "unclassified", label: "待分类" });
    expect(pending.disciplines).toEqual([{ code: "music-sound", label: "音乐与声音" }]);

    const multiCategory = { ...sourceRow, residency_programs: { ...sourceRow.residency_programs,
      category_code: "production", classification_evidence: { algorithmVersion: 2, suggestions: {
        disciplines: [], categories: [
          { code: "production", method: "body_rule", evidence: "independent studio work", strength: "purpose" },
          { code: "exhibition", method: "body_rule", evidence: "ends with a group exhibition", strength: "activity" },
        ],
      } } } } as OpportunityCatalogRow;
    const multi = mapOpportunityListItem(multiCategory, "zh", new Date());
    expect(multi.category.code).toBe("production");
    expect(multi.secondaryCategories).toEqual([{ code: "exhibition", label: "展览成果" }]);
    expect(mapOpportunityListItem({ ...multiCategory, residency_programs: { ...multiCategory.residency_programs, category_code: null } }, "zh", new Date()).secondaryCategories).toEqual([]);

    const photography = { ...sourceRow, title_en: "Residency for One Photographer", deadline_precision: "date_only",
      deadline_date: "2026-09-10", deadline_at: null, deadline_raw_text: "September 10, 2026",
      residency_programs: { ...row.residency_programs, discipline_codes: ["photography"] } } as OpportunityCatalogRow;
    const upcoming = mapOpportunityListItem(photography, "zh", new Date("2026-09-06"));
    expect(upcoming.status).toBe("closing");
    expect(upcoming.deadlineDisplay).toBe("September 10, 2026");
    expect(upcoming.deadlineUncertaintyNote).toBeTruthy();
    expect(upcoming.focusedDiscipline).toEqual({ code: "photography", label: "摄影" });
    expect(mapOpportunityListItem(photography, "en", new Date("2026-09-02")).focusedDiscipline?.label).toBe("Photography");
    expect(mapOpportunityListItem({ ...photography, title_en: "Residency for artists and photographers" }, "en", new Date()).focusedDiscipline).toBeNull();
    expect(mapOpportunityListItem({ ...photography, title_en: "Artist residency" }, "en", new Date()).focusedDiscipline).toBeNull();
    expect(mapOpportunityListItem({ ...photography, residency_programs: { ...photography.residency_programs,
      discipline_codes: ["photography", "interdisciplinary"] } }, "en", new Date()).focusedDiscipline).toBeNull();
    expect(mapOpportunityListItem({ ...photography, title_en: "Artist residency", residency_programs: { ...photography.residency_programs,
      classification_evidence: { suggestions: { categories: [], disciplines: [{ code: "photography", method: "source_field", evidence: "Photography" }] } } } }, "en", new Date()).focusedDiscipline?.code).toBe("photography");
  });
});
