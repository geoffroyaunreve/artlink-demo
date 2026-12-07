import { describe, expect, it } from "vitest";
import { collectionItemSchema } from "@/modules/collection/schemas";
import { prepareSourceListings, type CollectionObservation } from "@/modules/collection/prepare";
import { mapOpportunityListItem, type OpportunityCatalogRow } from "@/modules/opportunities/mapper";

const observation: CollectionObservation = {
  fetchedAt: "2026-12-06T08:00:00Z", contentHash: "a".repeat(32),
  item: collectionItemSchema.parse({
    schemaVersion: 1, sourceUrl: "https://on-the-move.org/news/test-residency",
    title: "Test Host: Artist Residency 2027", sourceCategories: ["Residencies"],
    sourceDisciplines: ["Visual Arts & Design"], destinationCountries: ["Italy", "France"],
    applicantTypes: ["Individuals"], mobility: ["In-person mobility"],
    bodyText: "Accommodation and funding details require the official terms.",
    officialLinkCandidates: ["https://host.example/call"],
    deadline: { date: "2026-12-06", rawText: "6 December 2026", precision: "date_only" },
    suggestions: { disciplines: [{ code: "visual-arts-design", evidence: "Visual Arts & Design", method: "source_field" }], categories: [] },
    fundingType: "unknown", applicationFeeStatus: "unknown", accommodationStatus: "unknown",
    acceptsInternational: null, reviewFlags: ["official_verification_required"],
  }),
};

describe("source-listed preparation", () => {
  it("prepares typed source evidence without inventing translations, money or location", () => {
    const result = prepareSourceListings([observation], {}, [], new Date("2026-12-06T12:00:00Z"));
    const draft = result.drafts[0];
    expect(draft.opportunity.verificationStatus).toBe("source_listed");
    expect(draft.opportunity.verifiedAt).toBeNull();
    expect(draft.opportunity.sourceCheckedAt).toBeNull();
    expect(draft.opportunity.titleZh).toBeNull();
    expect(draft.opportunity.destinationCountryCodes).toEqual(["IT", "FR"]);
    expect(draft.residencyProgram.countryCode).toBeNull();
    expect(draft.residencyProgram.mapLocation).toBeUndefined();
    expect(draft.opportunity.fundingType).toBe("unknown");
    expect(draft.opportunity.sourceDescriptionEn).not.toContain(observation.item.bodyText);
  });

  it("preserves conservative closing and holds host calls, archived and unchanged records", () => {
    expect(prepareSourceListings([observation], {}, [], new Date("2026-12-07T11:59:59Z")).drafts).toHaveLength(1);
    expect(prepareSourceListings([observation], {}, [], new Date("2026-12-07T12:00:00Z")).held[0].reason).toBe("source_deadline_elapsed");
    const prior = { slug: "existing", publication_status: "published", verification_status: "source_listed",
      collection_source_url: observation.item.sourceUrl, collection_content_hash: observation.contentHash,
      preparation_fingerprint: prepareSourceListings([observation], {}, [], new Date("2026-12-06T12:00:00Z")).drafts[0].opportunity.preparationFingerprint ?? null };
    const now = new Date("2026-12-06T12:00:00Z");
    expect(prepareSourceListings([observation], {}, [prior], now).held[0].reason).toBe("unchanged");
    expect(prepareSourceListings([observation], {}, [{ ...prior, verification_status: "verified" }], now).drafts).toHaveLength(0);
    expect(prepareSourceListings([observation], {}, [{ ...prior, publication_status: "archived" }], now).drafts).toHaveLength(0);
    const hostCall = { ...observation, item: { ...observation.item, reviewFlags: ["host_call_not_artist_application"] } };
    expect(prepareSourceListings([hostCall], {}, [], now).drafts).toHaveLength(0);
  });

  it("re-prepares a controlled correction without changing source evidence", () => {
    const now = new Date("2026-12-06T12:00:00Z");
    const draft = prepareSourceListings([observation], {}, [], now).drafts[0];
    const prior = { slug: draft.opportunity.slug, publication_status: "published", verification_status: "source_listed",
      collection_source_url: observation.item.sourceUrl, collection_content_hash: observation.contentHash,
      preparation_fingerprint: draft.opportunity.preparationFingerprint! };
    const next = prepareSourceListings([observation], { [observation.item.sourceUrl]: { titleEn: "Corrected residency title" } }, [prior], now);
    expect(next.drafts).toHaveLength(1);
    expect(next.drafts[0].opportunity.collectionContentHash).toBe(observation.contentHash);
  });

  it("maps English source content and multiple countries without claiming official checking", () => {
    const row = {
      slug: "source-call", title_zh: null, title_en: "Source Call", verification_status: "source_listed",
      source_collected_at: observation.fetchedAt, source_checked_at: null, source_name: "On the Move",
      source_url: observation.item.sourceUrl, destination_country_codes: ["IT", "FR"],
      deadline_precision: "date_only", deadline_date: "2026-12-06", deadline_at: null, deadline_raw_text: "6 December 2026",
      application_languages: [], duration_zh: null, duration_en: null, funding_type: "unknown",
      accommodation_status: "unknown", stipend_status: "unknown", application_fee_status: "unknown",
      residency_programs: { country_code: null, region_code: "europe", city_zh: null, city_en: null,
        name_zh: null, name_en: "Source Programme", summary_zh: null, summary_en: "Source Summary", category_code: "interdisciplinary",
        discipline_codes: [], organizations: { name_zh: null, name_en: "Source Host" } },
    } as unknown as OpportunityCatalogRow;
    const dto = mapOpportunityListItem(row, "zh", new Date("2026-12-06T12:00:00Z"));
    expect(dto.title).toBe("Source Call");
    expect(dto.location).toBe("意大利 / 法国");
    expect(dto.verificationStatus).toBe("source_listed");
    expect(dto.sourceCheckedAt).toBeNull();
    expect(dto.funding.label).toBe("待核实");
  });

  it("retains the real source name and host without relabeling ACA as On the Move", () => {
    const aca = { ...observation, item: { ...observation.item,
      sourceUrl: "https://artistcommunities.org/directory/open-calls/test-residency", title: "Wood Fellowship", hostName: "Museum Host", programName: "Museum Residency",
      destinationCountries: ["United States"] } };
    const result = prepareSourceListings([aca], {}, [], new Date("2026-12-06T12:00:00Z"));
    expect(result.drafts[0].opportunity.sourceName).toBe("Artist Communities Alliance");
    expect(result.drafts[0].opportunity.slug).toBe("aca-test-residency");
    expect(result.drafts[0].organization.nameEn).toBe("Museum Host");
    expect(result.drafts[0].residencyProgram.nameEn).toBe("Museum Residency");
    expect(result.drafts[0].opportunity.verifiedAt).toBeNull();
  });

  it("holds cross-source duplicates and existing hosts, including archived catalog matches", () => {
    const aca = { ...observation, item: { ...observation.item,
      sourceUrl: "https://artistcommunities.org/directory/open-calls/test-residency", hostName: "Test Host" } };
    const now = new Date("2026-12-06T12:00:00Z");
    expect(prepareSourceListings([observation, aca], {}, [], now).drafts).toHaveLength(1);
    const prior = { slug: "editorial", title_en: "Different editorial title", application_url: "https://host.example/call?utm_source=test",
      deadline_date: "2026-12-06", publication_status: "archived", verification_status: "verified", collection_source_url: null,
      collection_content_hash: null, preparation_fingerprint: null };
    expect(prepareSourceListings([aca], {}, [prior], now).held[0].reason).toBe("possible_cross_source_duplicate_requires_review");
    expect(prepareSourceListings([aca], {}, [], now, [{ slug: "host", name_en: "Test Host", publication_status: "published" }]).held[0].reason)
      .toBe("organization_requires_review");
  });

  it("never prepares NYFA for publication before its live parsing contract is verified", () => {
    const nyfa = { ...observation, item: { ...observation.item,
      sourceUrl: "https://www.nyfa.org/opportunities/opportunity-info/?id=12345678-1234-1234-1234-123456789abc" } };
    expect(prepareSourceListings([nyfa], {}, [], new Date("2026-12-06T12:00:00Z")).held[0].reason).toBe("nyfa_live_contract_not_verified");
  });

  it("holds profiles, examples, future openings and contradictory deadlines", () => {
    const now = new Date("2026-12-06T12:00:00Z");
    const withItem = (extra: Partial<typeof observation.item>) => ({ ...observation, item: { ...observation.item, ...extra } });
    expect(prepareSourceListings([withItem({ kind: "program_profile" })], {}, [], now).held[0].reason).toBe("program_profile_not_open_call");
    expect(prepareSourceListings([withItem({ reviewFlags: ["example_listing_not_a_real_call"] })], {}, [], now).held[0].reason).toBe("example_listing_not_a_real_call");
    expect(prepareSourceListings([withItem({ applicationStartDate: "2026-12-07" })], {}, [], now).held[0].reason).toBe("application_not_started");
    expect(prepareSourceListings([withItem({ reviewFlags: ["source_deadline_conflict"] })], {}, [], now).held[0].reason).toBe("source_deadline_conflict_needs_review");
  });

  it("uses stable distinct slugs for mixed-case source IDs and never silently upgrades HTTP application links", () => {
    const now = new Date("2026-12-06T12:00:00Z");
    const call = { ...observation, item: { ...observation.item,
      sourceUrl: "https://www.artconnect.com/opportunity/Mixed_Case", hostName: "Test Host" } };
    expect(prepareSourceListings([call], {}, [], now).drafts[0].opportunity.slug).toMatch(/^artconnect-id-[a-f0-9]{20}$/u);
    const http = { ...call, item: { ...call.item, officialLinkCandidates: ["http://host.example/call"] } };
    expect(prepareSourceListings([http], {}, [], now).drafts).toHaveLength(0);
    expect(prepareSourceListings([http], { [http.item.sourceUrl]: { applicationUrl: "https://host.example/call" } }, [], now).drafts).toHaveLength(1);
  });

  it("holds explicit future opening dates in source text and preserves the conservative opening boundary", () => {
    const call = { ...observation, item: { ...observation.item,
      bodyText: "Applications open: January 6, 2027Applications close: February 10, 2027",
      deadline: { date: "2027-02-10", rawText: "February 10, 2027", precision: "date_only" as const },
    } };
    expect(prepareSourceListings([call], {}, [], new Date("2026-12-07T11:00:00Z")).held[0].reason)
      .toBe("application_not_started");
    expect(prepareSourceListings([call], {}, [], new Date("2027-01-06T11:59:59Z")).drafts).toHaveLength(0);
    expect(prepareSourceListings([call], {}, [], new Date("2027-01-06T12:00:00Z")).drafts).toHaveLength(1);
    const conflict = { ...call, item: { ...call.item, applicationStartDate: "2027-01-07" } };
    expect(prepareSourceListings([conflict], {}, [], new Date("2027-01-08T12:00:00Z")).held[0].reason)
      .toBe("source_opening_date_conflict_needs_review");
  });

  it("holds ambiguous cross-platform host ownership instead of creating duplicate organizations", () => {
    const other = { ...observation, item: { ...observation.item,
      sourceUrl: "https://artistcommunities.org/directory/open-calls/another-residency", title: "Another Residency",
      hostName: "Test Host", officialLinkCandidates: ["https://another.example/apply"] } };
    const result = prepareSourceListings([observation, other], {}, [], new Date("2026-12-06T12:00:00Z"));
    expect(result.drafts).toHaveLength(1);
    expect(result.held[0].reason).toBe("organization_requires_review");
    expect(prepareSourceListings([other, observation], {}, [], new Date("2026-12-06T12:00:00Z")).drafts)
      .toEqual(result.drafts);
  });
});
