import { describe, expect, it, vi } from "vitest";
import { enrichLinkedApplication } from "@/modules/collection/linkedDetails";
import { sourceRequiredSpokenLanguages } from "@/modules/collection/eligibilityFacts";
import { sourceDetailValues } from "@/modules/collection/details";
import { collectionItemSchema } from "@/modules/collection/schemas";
import { prepareSourceListings } from "@/modules/collection/prepare";

const url = "https://goodhartartistresidency.org/apply-now/";
const item = collectionItemSchema.parse({
  schemaVersion: 1, sourceUrl: "https://artistcommunities.org/directory/open-calls/good-hart-artist-residency-open-call-residencies-2027-and-early-2028",
  title: "Good Hart Residency", hostName: "Good Hart", sourceCategories: ["Residencies"], sourceDisciplines: [],
  destinationCountries: ["United States"], applicantTypes: [], mobility: [],
  bodyText: "Residency Fees 0 US Dollar (USD) Application Fee 35 US Dollar (USD)",
  officialLinkCandidates: [url],
  deadline: { date: "2027-01-12", rawText: "January 12, 2027", precision: "date_only" },
  suggestions: { disciplines: [], categories: [] }, fundingType: "unknown", applicationFeeStatus: "unknown", accommodationStatus: "unknown",
  acceptsInternational: null, reviewFlags: ["official_verification_required"],
});
const html = `<main><h1>Apply Now</h1><p>The call is now open through January 12, 2027, at 11:59 p.m. EST</p>
  <h3>Application Requirements</h3><h4>Applications must include:</h4>
  <ul><li>Resume/CV</li><li>Portfolio (PDF, maximum 10 MB)</li><li>Application fee of $35.</li></ul>
  <h4>Notes:</h4><p>Travel costs and obtaining a Visa, if needed, are the responsibility of selected residents.</p>
  <footer><p>Unrelated application requirements</p></footer></main>`;

describe("linked official application details", () => {
  it("matches a shared price table to the exact residency session and retains all room tiers", async () => {
    const applyUrl = "https://www.argo-arts.com/apply";
    const call = { ...item, sourceUrl: "https://resartis.org/open-call/argo-self-directed-example/", hostName: "Argo Arts",
      title: "Argo Self-Directed Residency: 19 April – 1 May 2027", officialLinkCandidates: [applyUrl],
      bodyText: "Duration of residency 12 nights: 19 April – 1 May 2027 Fees and support €600 – €960 for the whole residency." };
    const row = (year: string, price: string) => `<tr><th><span class="argo-kind">Self-Directed</span><time datetime="${year}-04-19">19 April</time><time datetime="${year}-05-01">1 May</time></th><td data-label="Nights">12</td><td data-label="Shared room">${price}</td><td data-label="Private room">€780</td><td data-label="Deluxe room">€960</td></tr>`;
    const page = `<div>Total price per person for the whole session, in euros.<table><thead><tr><th>Session</th><th>Nights</th><th>Shared room</th><th>Private room</th><th>Deluxe room</th></tr></thead><tbody>${row("2026", "€400")}${row("2027", "€600")}</tbody></table></div>`;
    const read = vi.fn(async () => page);
    const result = await enrichLinkedApplication(call, read);
    expect(read).toHaveBeenCalledExactlyOnceWith(applyUrl);
    expect(result.details?.[0].text).toContain("Shared room €600; Private room €780; Deluxe room €960");
    expect(result.details?.[0].text).not.toContain("€400");
    expect(sourceDetailValues(result).programFee).toEqual({ status: "paid", amount: null, currency: null });
    const stale = await enrichLinkedApplication(call, async () => page.replaceAll("2027-", "2026-"));
    expect(stale.reviewFlags).toContain("linked_details_unavailable");
    expect(stale.details).toEqual([]);
    const mismatch = await enrichLinkedApplication({ ...call, title: "Argo Self-Directed Residency: 20 April – 1 May 2027" }, read);
    expect(mismatch.details).toBeUndefined();
    const ambiguous = await enrichLinkedApplication(call, async () => page.replace(row("2026", "€400"), row("2027", "€400")));
    expect(ambiguous.details).toEqual([]);
    const conflict = await enrichLinkedApplication(call, async () => page.replace(row("2027", "€600"), row("2027", "€700")));
    expect(conflict.details).toEqual([]);
  });
  it("supplements matching directory calls with actual application materials and explicit support", async () => {
    const read = vi.fn(async () => html);
    const enriched = await enrichLinkedApplication(item, read);
    expect(read).toHaveBeenCalledExactlyOnceWith(url);
    const values = sourceDetailValues(enriched);
    expect(values.requirements.join(" ")).toContain("maximum 10 MB");
    expect(values.requirements.join(" ")).not.toContain("Unrelated");
    expect(values.applicationFee).toEqual({ status: "paid", amount: 35, currency: "USD" });
    expect(values.travelSupportStatus).toBe("not_provided");
    expect(values.evidenceUrls).toContain(url);
    const [draft] = prepareSourceListings([{ item: enriched, fetchedAt: "2026-12-22T00:00:00Z", contentHash: "a".repeat(32) }], {}, [], new Date("2026-12-22")).drafts;
    expect(draft.opportunity.verificationStatus).toBe("source_listed");
    expect(draft.opportunity.riskNotesEn).toContain(`Additional detail source (not independently verified): ${url}`);
  });

  it("does not attach details from a different call, an old edition, or an unconfirmed URL", async () => {
    const read = vi.fn(async () => html);
    expect((await enrichLinkedApplication({ ...item, sourceUrl: "https://artistcommunities.org/directory/open-calls/other-call" }, read)).details).toBeUndefined();
    expect((await enrichLinkedApplication({ ...item, officialLinkCandidates: [`${url}?other=1`] }, read)).details).toBeUndefined();
    expect(read).not.toHaveBeenCalled();
    const conflicting = await enrichLinkedApplication(item, async () => html.replace("January 12, 2027", "January 12, 2026"));
    expect(conflicting.details).toEqual([]);
    expect(conflicting.reviewFlags).toContain("linked_deadline_conflict");
    expect(prepareSourceListings([{ item: conflicting, fetchedAt: "2026-12-22T00:00:00Z", contentHash: "b".repeat(32) }], {}, [], new Date("2026-12-22")).held[0].reason)
      .toBe("source_deadline_conflict_needs_review");
  });

  it("uses the deadline value rather than the nearby results date and retains the actual benefit list", async () => {
    const mnwalUrl = "https://mnwal.cl/en/residencia-2027";
    const mnwalItem = { ...item, sourceUrl: "https://on-the-move.org/news/espacio-mnwal-residency-palestinian-artists-living-palestine-chile", title: "MNWAL Artistic Residency",
      officialLinkCandidates: [mnwalUrl], bodyText: "",
      deadline: { date: "2026-12-30", rawText: "30 December 2026", precision: "date_only" as const } };
    const page = `<main><h2>Application deadline</h2><p>30 December 2026</p><h2>Results</h2><p>20 January 2027</p>
      <h2>Who Can Apply?</h2><p>The open call is for artists aged 25 or older who currently live in the territories of Palestine.</p>
      <p>Applicants must be able to communicate and work in Spanish or English, which is an essential requirement of the residency.</p>
      <p>We welcome proposals in different disciplines and formats.</p>
      <h2>What Does MNWAL Offer?</h2><p>The residency includes:</p>
      <ul><li>Round-trip international flights.</li><li>Travel insurance.</li><li>Accommodation for the duration of the residency.</li><li>USD 500 for living expenses and USD 300 for materials.</li><li>A workspace for research and experimentation.</li></ul>
      <h2>Selection Process and Jury</h2><h2>How to Apply</h2>
      <p>Applicants must submit the following information through the application form on this website:</p><ul><li>Portfolio (PDF)</li><li>Residency proposal (maximum 500 words)</li></ul>
      <h2>Open call opens</h2><p>25 November 2026</p><h2>Application deadline</h2><p>30 December 2026</p></main>`;
    const enriched = await enrichLinkedApplication(mnwalItem, async () => page);
    const values = sourceDetailValues(enriched);
    expect(values).toMatchObject({ accommodationStatus: "provided", studioStatus: "provided", travelSupportStatus: "provided", stipendStatus: "provided", stipendAmount: { amount: 500, currency: "USD" }, internationalRestricted: true });
    expect(sourceRequiredSpokenLanguages(values.sections)).toEqual(["es", "en"]);
    expect(values.requirements.join(" ")).toContain("maximum 500 words");
    const changed = await enrichLinkedApplication(mnwalItem, async () => page.replaceAll("30 December 2026", "29 December 2026"));
    expect(changed.reviewFlags).toContain("linked_deadline_conflict");
    expect(changed.details).toEqual([]);
  });

  it("separates residency dates from the application deadline on a combined line", async () => {
    const officialUrl = "https://eutopiaart.com/nature-perception-monastery";
    const call = { ...item, sourceUrl: "https://resartis.org/open-call/open-call-nature-perception-art-residency-in-a-monastery-2026/",
      bodyText: "", officialLinkCandidates: [officialUrl], deadline: { date: "2026-12-31", rawText: "31 December 2026", precision: "date_only" as const } };
    const page = `<main><p>4-15 May /15-26 May / 1-10 June 2027 4th round of applications · Deadline 31 December 2026</p>
      <p>€1,780 per person</p><p>10 days (9 overnight stays)</p><p>✓ Bus from Athens to Monastery and return to Athens included</p></main>`;
    const result = await enrichLinkedApplication(call, async () => page);
    expect(result.reviewFlags).not.toContain("linked_deadline_conflict");
    const values = sourceDetailValues(result);
    expect(values.programFee.status).toBe("paid");
    expect(values.localTravel).toBe(true);
    expect(values.duration).toContain("10 days");
  });

  it("holds a subsequent failed linked refresh when previous publication included linked evidence", async () => {
    const unavailable = await enrichLinkedApplication(item, async () => { throw new Error("403"); });
    expect(unavailable.reviewFlags).toContain("linked_details_unavailable");
    const existing = [{ slug: "goodhart", publication_status: "published", verification_status: "source_listed",
      collection_source_url: item.sourceUrl, collection_content_hash: "b".repeat(32), preparation_fingerprint: null,
      risk_notes_en: [`Additional detail source (not independently verified): ${url}`] }];
    expect(prepareSourceListings([{ item: unavailable, fetchedAt: "2026-12-22T00:00:00Z", contentHash: "c".repeat(32) }], {}, existing, new Date("2026-12-22")).held[0].reason)
      .toBe("linked_detail_refresh_incomplete");
  });
});

describe("official calls sharing a programme page", () => {
  const officialUrl = "https://tomaunrestored.com/artistresidency/2027-sumi-ink-art/";
  const spring = { ...item,
    sourceUrl: "https://resartis.org/open-call/open-call-sumi-ink-art-residency-spring-session-march-2027/",
    officialLinkCandidates: [officialUrl], bodyText: "",
    deadline: { date: "2027-01-31", rawText: "January 31, 2027", precision: "date_only" as const } };
  const autumn = { ...spring,
    sourceUrl: "https://resartis.org/open-call/open-call-sumi-ink-art-residency-autumn-session-november-2027/",
    deadline: { date: "2027-06-30", rawText: "June 30, 2027", precision: "date_only" as const } };
  const page = `<main><h2>2027 Program Dates</h2><p>Spring Session: March 13 – April 9, 2027</p>
    <p>Autumn Session: November 20 – December 17, 2027</p>
    <h2>2027 Spring Session – OPENING SPECIAL RATE</h2>
    <p>From 435,000 JPY for rooms in Toma Beige</p><p>From 523,000 JPY for rooms in Toma House</p>
    <h2>2027 Autumn Session:</h2><p>From 535,000 JPY for rooms in Toma Beige</p><p>From 623,000 JPY for rooms in Toma House</p>
    <h2>Notes for artists applying for external grants or fundings:</h2>
    <p>This is a self-funded open-call program. Participants must cover all their own expenses throughout the program.</p>
    <h2>Application Deadlines</h2><p>Spring Session: January 31, 2027</p><p>Autumn Session: June 30, 2027</p>
    <p>Early application is encouraged.</p>
    <h3>Q3: What does the program fee cover?</h3><p>Private bedroom accommodation for the duration of the four-week residency</p>
    <p>Shared studio, kitchen, toilet, shower, and laundry facilities</p>
    <h3>Q4: What is not covered?</h3><p>Flight tickets and transportation costs</p><h3>Q5: Materials</h3></main>`;

  it("keeps the spring and autumn price tiers separate and recognises included lodging and shared facilities", async () => {
    const a = sourceDetailValues(await enrichLinkedApplication(spring, async () => page));
    const b = sourceDetailValues(await enrichLinkedApplication(autumn, async () => page));
    expect(a.cost).toContain("435,000 JPY");
    expect(a.cost).not.toContain("535,000 JPY");
    expect(b.cost).toContain("535,000 JPY");
    expect(b.cost).not.toContain("435,000 JPY");
    for (const result of [a, b]) {
      expect(result).toMatchObject({ programFee: { status: "paid", amount: null, currency: null },
        accommodationStatus: "provided", accommodationCost: "included", studioStatus: "shared", travelSupportStatus: "not_provided", fundingType: "self_funded" });
    }
    expect(a.programFeeTerms).toBe("From 435,000 JPY for rooms in Toma Beige");
    expect(b.programFeeTerms).toBe("From 535,000 JPY for rooms in Toma Beige");
    const wrongDeadline = await enrichLinkedApplication(spring, async () => page.replace("January 31, 2027", "January 30, 2027"));
    expect(wrongDeadline.reviewFlags).toContain("linked_deadline_conflict");
    expect(wrongDeadline.details).toEqual([]);
  });

  it("uses only the specified package term and recognises its explicit fee and language requirement", async () => {
    const repair = { ...spring, sourceUrl: "https://resartis.org/open-call/repair-program-1-package-residency-coordinator-guided-stay/",
      officialLinkCandidates: ["https://www.paradiseair.info/en/opencall/artist-residency/repair-program/"],
      deadline: { date: "2027-01-10", rawText: "January 10, 2027", precision: "date_only" as const } };
    const html = `<main><p>The RePAIR Program is for self-funded artists who choose to reside and work at PARADISE AIR on their own initiative.</p>
      <h2>Requirements for Resident Artists</h2><p>Ability to communicate in English or Japanese.</p>
      <h2>What PARADISE AIR Provides</h2><p>A private studio room in PARADISE AIR.</p><p>Maximum occupancy: 2 adults per room</p><h3>Shared Facilities</h3>
      <p>6 weeks / 1 room: JPY 420,000 (tax included)</p><h3>Term 5</h3><p>Application Deadline: November 30, 2026, 23:59 JST</p>
      <h3>Term 6</h3><p>Application Deadline: January 10, 2027, 23:59 JST</p>
      <h3>[2] Flexible Residency (Self-Guided Stay)</h3><p>1 week / 1 room: JPY 117,000 (tax included)</p></main>`;
    const values = sourceDetailValues(await enrichLinkedApplication(repair, async () => html));
    expect(values.cost).toContain("420,000");
    expect(values.cost).not.toContain("117,000");
    expect(values).toMatchObject({ programFee: { status: "paid" }, studioStatus: "provided", fundingType: "self_funded" });
    expect(values.programFeeTerms).toBe("6 weeks / 1 room: JPY 420,000 (tax included)");
    expect(sourceRequiredSpokenLanguages(values.sections)).toEqual(["en", "ja"]);
  });
});

it("checks the proposal deadline separately from a result date and reads application material sections", async () => {
  const call = { ...item, sourceUrl: "https://artistcommunities.org/directory/open-calls/sediment-what-comes-us",
    officialLinkCandidates: ["https://astudiointhewoods.org/apply-for-sediment-what-we-bring-with-us-residencies/"],
    bodyText: "", deadline: { date: "2027-02-22", rawText: "February 22, 2027", precision: "date_only" as const } };
  const page = `<main><p>Proposals are due February 22, 2027 and residencies will be awarded by May 7, 2027.</p>
    <p>Local, national, and international visual artists are eligible to apply. Both established and emerging artists may apply.</p>
    <p>Submit the following on Dropbox:</p><p>Proposal of work – no more than 2 pages in length.</p><p>Resume</p>
    <p>Proposal, resume, and work samples should be submitted via Dropbox.</p></main>`;
  const enriched = await enrichLinkedApplication(call, async () => page);
  expect(sourceDetailValues(enriched)).toMatchObject({ acceptsInternational: true, suitableForEmergingArtists: true });
  expect(sourceDetailValues(enriched).requirements.join(" ")).toContain("no more than 2 pages");
  const wrong = await enrichLinkedApplication({ ...call, deadline: { ...call.deadline, date: "2027-05-07" } }, async () => page);
  expect(wrong.reviewFlags).toContain("linked_deadline_conflict");
});

it("uses a linked PDF only for its matching edition, keeping the physical language requirements distinct", async () => {
  const officialUrl = "https://tomaunrestored.com/artistresidency/2027-sumi-ink-art/";
  const pdf = "https://tomaunrestored.com/artistresidency/wp-content/uploads/2026/11/Application-Guidelines_Sumi-Ink-Art-2027_Toma-House-AIR.pdf";
  const call = { ...item, bodyText: "", sourceUrl: "https://resartis.org/open-call/open-call-sumi-ink-art-residency-spring-session-march-2027/",
    officialLinkCandidates: [officialUrl], deadline: { date: "2027-01-31", rawText: "January 31, 2027", precision: "date_only" as const } };
  const html = `<main><p>The Sumi Ink Art Residency is a four-week program</p><h2>Application Deadlines</h2>
    <p>Spring Session: January 31, 2027</p><p>Early application is encouraged.</p><a href="${pdf}">Application Guidelines</a></main>`;
  const lines = ["2027 Sumi Ink Art Residency", "Instruction language: English", "Applicants must:",
    "I. Have sufficient English proficiency to participate in lessons and communicate with the", "instructor and fellow participants.",
    "TOMA HOUSE AIR • tomaunrestored.com/ artistresidency/ 1", "○ Spring Session: January 31, 2027", "○ Autumn Session: June 30, 2027"];
  const reader = vi.fn(async () => lines);
  const result = await enrichLinkedApplication(call, async () => html, reader);
  expect(reader).toHaveBeenCalledExactlyOnceWith(pdf);
  expect(sourceRequiredSpokenLanguages(sourceDetailValues(result).sections)).toEqual(["en"]);
  expect(sourceDetailValues(result).applicationLanguages).toEqual([]);
  const stale = await enrichLinkedApplication(call, async () => html, async () => lines.map(line => line.replace("January 31, 2027", "January 30, 2027")));
  expect(stale.reviewFlags).toContain("linked_deadline_conflict");
  expect(stale.details).toEqual([]);
  const detached = await enrichLinkedApplication(call, async () => html.replace(pdf, "https://example.org/old.pdf"), reader);
  expect(detached.details?.some(section => section.sourceUrl === pdf)).toBe(false);
});
