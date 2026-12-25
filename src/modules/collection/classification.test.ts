import { describe, expect, it } from "vitest";
import { selectSuggestedCategory, suggestDimensions } from "./classify";
import { planClassifications, type ClassificationCatalogRow } from "./classification";
import { collectionItemSchema } from "./schemas";

describe("evidence-based programme types and creative disciplines", () => {
  it("keeps painting, photography, writing, dance and performance independent of programme type", () => {
    const suggestions = suggestDimensions("Artist residency", [], "Open to painters, photographers, writers, dancers and performance artists.");
    expect(suggestions.disciplines.map((entry) => entry.code)).toEqual(expect.arrayContaining(["painting", "photography", "literature", "dance", "performance"]));
    expect(selectSuggestedCategory(suggestions.categories)).toBeNull();
  });
  it.each([
    ["Nature Art Residency", "ecology"], ["AI Residency", "technology"],
    ["Community Engagement Residency", "community"], ["Exhibition-led Residency", "exhibition"],
    ["Research Residency", "research"], ["Open Studio Residency", "production"],
    ["Interdisciplinary Residency", "interdisciplinary"],
  ])("recognizes an explicit %s without relying on verification level", (title, code) => {
    expect(selectSuggestedCategory(suggestDimensions(title, []).categories)).toBe(code);
  });
  it("does not infer themes from scenery, eligibility lists, facilities or negated claims", () => {
    for (const body of ["Enjoy a studio in rural nature.", "The space hosts Robotics classes on Monday evenings.",
      "Open to research-based practices, environmental arts and social practice.", "This is not a research-focused residency.",
      "The residency offers space to develop professional networks."]) {
      expect(selectSuggestedCategory(suggestDimensions("A residency", [], body).categories)).toBeNull();
    }
    expect(suggestDimensions("A residency", [], "Photography is not accepted.").disciplines).toEqual([]);
    expect(selectSuggestedCategory(suggestDimensions("Digital Photography Residency", []).categories)).toBeNull();
  });
  it("uses programme description rather than a structured eligibility list as theme evidence", () => {
    const body = "Description: Artists have dedicated studio time to create new work. Eligibility Artists Discipline Social Practice Environmental Arts New Media";
    const result = suggestDimensions("A residency", ["Photography"], body, [], "https://host.example/call");
    expect(selectSuggestedCategory(result.categories)).toBe("production");
    expect(result.categories.map((entry) => entry.code)).toEqual(["production"]);
    expect(result.disciplines[0].method).toBe("source_field");
  });
  it("leaves conflicting types unclassified and preserves their evidence", () => {
    const suggestions = suggestDimensions("Climate Research Residency", []);
    expect(suggestions.categories).toHaveLength(2);
    expect(selectSuggestedCategory(suggestions.categories)).toBeNull();
  });
  it("prioritizes explicit project objectives and preserves secondary activities", () => {
    const suggestions = suggestDimensions("Visual arts residency", [], "Residents have time for independent studio work. Each session ends with a group exhibition. The programme supports community-building.");
    expect(selectSuggestedCategory(suggestions.categories)).toBe("production");
    expect(suggestions.categories).toEqual(expect.arrayContaining([
      expect.objectContaining({ code: "production", strength: "purpose" }),
      expect.objectContaining({ code: "exhibition", strength: "activity" }),
      expect.objectContaining({ code: "community", strength: "activity" }),
    ]));
    expect(selectSuggestedCategory(suggestDimensions("Self-directed residency", [], "The programme is dedicated to artistic research.").categories)).toBe("research");
    expect(selectSuggestedCategory(suggestDimensions("Artist residency", [], "The programme focuses on ecology. It is dedicated to artistic research.").categories)).toBeNull();
  });
  it("limits category evidence to programme descriptions and excludes incidental offerings", () => {
    const source = "https://artistcommunities.org/directory/open-calls/test";
    const listing = suggestDimensions("Artist residency", [], "Residents have dedicated studio time. Deadline January 12, 2027 Residency Eligibility Discipline Environmental Arts Social Practice", [], source);
    expect(listing.categories.map(item => item.code)).toEqual(["production"]);
    for (const body of ["The programme is open to artists working in ecological art.", "The residency offers accommodation and community-building.", "There is a group exhibition opportunity.", "The call is for a research and/or creation residency."]) {
      expect(selectSuggestedCategory(suggestDimensions("Artist residency", [], body).categories)).toBeNull();
    }
    expect(selectSuggestedCategory(suggestDimensions("Glaze Developing Residency", [], "Artists can develop new work.").categories)).toBe("technology");
  });
  it("does not turn broad visual arts or all disciplines into every specific medium", () => {
    expect(suggestDimensions("Artist residency", ["Visual Arts"], "Open to all disciplines.").disciplines.map((entry) => entry.code)).toEqual(["visual-arts-design"]);
  });
  it("recognizes project deliverables and school collaboration while keeping broad applicant groups unclassified", () => {
    expect(selectSuggestedCategory(suggestDimensions("Artists and Writers Residency", []).categories)).toBeNull();
    expect(selectSuggestedCategory(suggestDimensions("Artist residency", [], "The programme requires residents to achieve at least one book project.").categories)).toBe("production");
    const collaboration = suggestDimensions("Artist residency", [],
      "Artists will spend six weeks working with students through shared creative activities.");
    expect(selectSuggestedCategory(collaboration.categories)).toBe("community");
  });
  it("maps explicit source-field aliases without deriving the programme type from the medium", () => {
    const result = suggestDimensions("Artist residency", ["Choreography", "Acting", "Poetry", "Fiction", "Digital Media"]);
    expect(result.disciplines.map((item) => item.code)).toEqual(["dance", "performance", "literature", "digital-art"]);
    expect(selectSuggestedCategory(result.categories)).toBeNull();
  });
});

const sourceUrl = "https://on-the-move.org/news/photo-residency";
const observation = { fetchedAt: "2026-12-09T00:00:00Z", contentHash: "a".repeat(32), item: collectionItemSchema.parse({
  schemaVersion: 1, sourceUrl, title: "Photography Residency", sourceCategories: ["Residencies"], sourceDisciplines: [],
  destinationCountries: ["Italy"], applicantTypes: [], mobility: [], bodyText: "Artists have dedicated studio time.",
  officialLinkCandidates: [], deadline: null, suggestions: { categories: [], disciplines: [] },
  fundingType: "unknown", applicationFeeStatus: "unknown", accommodationStatus: "unknown", acceptsInternational: null, reviewFlags: [],
}) };
const row: ClassificationCatalogRow = {
  slug: "source-opportunity", title_en: "Photography Residency", publication_status: "published", verification_status: "source_listed",
  collection_source_url: sourceUrl, collection_content_hash: observation.contentHash, updated_at: "2026-12-09T00:00:00Z",
  application_open_at: null, deadline_precision: "date_only", deadline_date: "2026-12-31", deadline_at: null,
  residency_programs: { slug: "source-program", category_code: "interdisciplinary", discipline_codes: [],
    publication_status: "published", updated_at: "2026-12-09T00:00:00Z" },
};
const now = new Date("2026-12-09T01:00:00Z");

describe("classification review plans", () => {
  it("keeps a previously published category when the updated rules lack clear evidence", () => {
    const result = planClassifications([{ ...observation, item: { ...observation.item, title: "Artist residency", bodyText: "Accommodation is provided." } }], [row], now);
    expect(result.drafts).toEqual([]);
    expect(result.held[0].reason).toBe("existing_category_needs_review");
  });
  it("builds a narrow draft without changing verification, deadlines or locations", () => {
    const plan = planClassifications([observation], [row], now);
    expect(plan.drafts[0].categoryCode).toBe("production");
    expect(plan.drafts[0].disciplineCodes).toEqual(["photography"]);
    expect(plan.drafts[0]).not.toHaveProperty("verificationStatus");
    expect(plan.drafts[0]).not.toHaveProperty("deadline");
    expect(plan.drafts[0]).not.toHaveProperty("mapLocation");
    expect(row.residency_programs.category_code).toBe("interdisciplinary");
  });
  it("protects verified, archived, shared, expired and changed-source records", () => {
    expect(planClassifications([observation], [{ ...row, verification_status: "verified" }], now).drafts).toEqual([]);
    expect(planClassifications([observation], [{ ...row, publication_status: "archived" }], now).drafts).toEqual([]);
    expect(planClassifications([observation], [row, { ...row, slug: "other", verification_status: "verified" }], now).drafts).toEqual([]);
    expect(planClassifications([observation], [{ ...row, deadline_date: "2026-12-08" }], now).drafts).toEqual([]);
    expect(planClassifications([{ ...observation, contentHash: "b".repeat(32) }], [row], now).drafts).toEqual([]);
  });
  it("is idempotent regardless of JSONB object key order", () => {
    const draft = planClassifications([observation], [row], now).drafts[0];
    const same = { ...row, residency_programs: { ...row.residency_programs, category_code: draft.categoryCode,
      discipline_codes: draft.disciplineCodes, classification_evidence: {
        sourceUrl: draft.evidence.sourceUrl, suggestions: draft.evidence.suggestions, rulesVersion: 1, algorithmVersion: 3,
      } } };
    expect(planClassifications([observation], [same], now).drafts).toEqual([]);
  });
  it("preserves an explicitly reviewed classification during later automatic runs", () => {
    const editorial = { ...row, residency_programs: { ...row.residency_programs,
      category_code: "research", classification_evidence: { editorialOverride: true } } };
    const result = planClassifications([observation], [editorial], now);
    expect(result.drafts).toEqual([]);
    expect(result.held[0].reason).toBe("editorial_classification_preserved");
  });
});
