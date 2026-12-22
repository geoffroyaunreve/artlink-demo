import { describe, expect, it } from "vitest";
import { parseResArtisArticle, parseResArtisDirectory, parseAirJArticle, parseChinaArticle, parseChinaDirectory } from "@/modules/collection/networks";
import { parseArtConnectArticle, parseArtConnectDirectory, parseArtRabbitArticle, parseArtRabbitDirectory,
  parseArtquestArticle, parseArtquestDirectory } from "@/modules/collection/artsDirectories";
import { canonicalCollectionUrl, sourceNextPage } from "@/modules/collection/sources";
import { parseAcaArticle } from "@/modules/collection/directories";
import { parseCreativeWestArticle, parseCreativeWestDirectory, parseRuArticle } from "@/modules/collection/platforms";
import { collectSource } from "@/modules/collection/service";
import { parseCulture360Article, parseCulture360Directory, parseEfluxArticle, parseEfluxDirectory } from "@/modules/collection/announcements";

// Minimal source contracts, never imported as real catalog data.
const entry = { sourceUrl: "https://resartis.org/open-call/test-call/", title: "Test Residency", sourceCategories: ["Residencies"] };

describe("residency source coverage", () => {
  it("keeps encoded identities and expected trailing slashes while rejecting cross-site and encoded path traversal", () => {
    expect(canonicalCollectionUrl("res_artis", "/open-call/air_mcube-%f0%9f%8d%81/?utm_source=site"))
      .toBe("https://resartis.org/open-call/air_mcube-%F0%9F%8D%81/");
    expect(canonicalCollectionUrl("air_j", "/en/program/%e3%80%90hyogo%e3%80%91/"))
      .toBe("https://air-j.info/en/program/%E3%80%90hyogo%E3%80%91/");
    expect(() => canonicalCollectionUrl("air_j", "/en/program/%2Fprivate/")).toThrow();
    expect(() => canonicalCollectionUrl("res_artis", "https://evil.example/open-call/test/")).toThrow();
    expect(sourceNextPage("air_j", "/en/program/page/2/", "https://air-j.info/en/program/")).toBe("https://air-j.info/en/program/page/2/");
    expect(() => sourceNextPage("artconnect", "https://elsewhere.example/opportunities/residencies?page=2", "https://www.artconnect.com/opportunities/residencies")).toThrow();
  });

  it("reports incomplete Res Artis coverage and conflicting source deadlines without upgrading HTTP links", () => {
    const list = `<main><article class="open_call"><h2><a href="/open-call/test-call/">Test Residency</a></h2>
      <dt>Deadline: 07 Dec 2026<br>Country: Serbia</dt></article></main><script>{"total_rows":2}</script>`;
    const page = parseResArtisDirectory(list);
    expect(page.entries[0].destinationCountries).toEqual(["Serbia"]);
    expect(page.warning).toContain("1 of 2");
    const item = parseResArtisArticle(`<h1 class="entry-title">Test Residency</h1><article class="open_call">
      <div class="entry-content">Deadline ROLLING.</div><h5>Application deadline</h5><span>2026-12-07</span>
      <h5>Location</h5><span>Serbia</span><a href="https://resartis.org/listings/studio/">Studio Host</a>
      <a href="http://studio.example/apply">More information</a></article>`, page.entries[0]);
    expect(item.deadline?.rawText).toBe("2026-12-07");
    expect(item.hostName).toBe("Studio Host");
    expect(item.officialLinkCandidates).toEqual(["http://studio.example/apply"]);
    expect(item.reviewFlags).toContain("source_deadline_conflict");
  });

  it("preserves paragraph and list boundaries for flattened source instructions", () => {
    const item = parseResArtisArticle(`<h1 class="entry-title">Test Residency</h1><article class="open_call"><div class="entry-content"><h3>Application information</h3><p>Submit a <strong>portfolio</strong>.</p><p>Submit CV.</p><h3>Fees and support</h3><p>The residency fee is <strong>500 EUR</strong>.</p></div></article>`, entry);
    expect(item.bodyText).toContain("Submit a portfolio.\nSubmit CV.");
    expect(item.details?.find((detail) => detail.kind === "requirements")?.text).toBe("Submit a portfolio. Submit CV.");
  });

  it("reads only public ArtConnect residency fields and keeps visible time wording as source evidence", () => {
    const page = parseArtConnectDirectory(`<h1>Artist Residencies</h1><a href="/opportunity/AbC_123">Research Call</a>
      <a href="/opportunity/AbC_123">See more -&gt;</a><a rel="next" href="?page=2">Next</a>`, "https://www.artconnect.com/opportunities/residencies");
    expect(page.entries).toHaveLength(1);
    const html = `<section><div><div><h1>Research Call</h1></div></div><a href="/studio-Host123">Studio Host</a></section>
      <a href="/opportunities?types=ART_RESIDENCY">Residency</a><div>Deadline:</div><div><span>Jan. 5, 2027</span><span>at 12:30 UTC</span></div>
      <div>Location:</div><div>Philadelphia, USA</div><button>Apply now</button>`;
    const item = parseArtConnectArticle(html, page.entries[0]);
    expect(item.deadline).toEqual({ rawText: "Jan. 5, 2027 at 12:30 UTC", date: "2027-01-05", precision: "date_only" });
    expect(item.destinationCountries).toEqual(["United States"]);
    expect(item.officialLinkCandidates).toEqual([]);
    expect(item.applicationFeeStatus).toBe("unknown");
  });

  it("does not turn ArtRabbit audience regions into destinations or collect unrelated awards", () => {
    const page = parseArtRabbitDirectory(`<div class="artopp"><h3>Artist in Residence | Promoted</h3><h2><a href="/artist-opportunities/2026/december/test">Test Residency</a></h2></div>
      <div class="artopp"><h3>Prizes and Awards</h3><h2><a href="/artist-opportunities/2026/december/prize">Prize</a></h2></div>`);
    expect(page.entries).toHaveLength(1);
    const item = parseArtRabbitArticle(`<h1 class="b_large-heading">Test Residency</h1><div class="main"><div class="m_body-copy">
      <span class="l_blue">Deadline 05 January 2027</span><div class="l_black">Organiser: Studio</div>
      <div class="l_nomarginp">Locations: Europe, International</div><a class="b_submit" href="https://studio.example/apply">Apply</a></div></div>`, page.entries[0]);
    expect(item.destinationCountries).toEqual([]);
    expect(item.sourceLocationLabels).toEqual(["Europe", "International"]);
    expect(item.officialLinkCandidates).toEqual(["https://studio.example/apply"]);
  });

  it("reads AIR_J application ranges separately from residency dates and never infers support from prose", () => {
    const item = parseAirJArticle(`<article class="program_detail_area"><h2>Summer Research</h2><table>
      <tr><th>Program</th><td>Research Studio</td></tr><tr><th>Application period</th><td>Dec. 20, 2026 (Sun.) - Jan. 5, 2027 (Tue.)</td></tr>
      <tr><th>Residency period</th><td>June 2027 - August 2027</td></tr>
      <tr><th>Residency location</th><td><a href="https://studio.example/">Moriya, Japan</a></td></tr></table></article>`,
    { ...entry, sourceUrl: "https://air-j.info/en/program/summer/" });
    expect(item.applicationStartDate).toBe("2026-12-20");
    expect(item.deadline?.date).toBe("2027-01-05");
    expect(item.deadline?.rawText).toContain("Dec. 20");
    expect(item.destinationCountries).toEqual(["Japan"]);
    expect(item.accommodationStatus).toBe("unknown");
  });

  it("uses Artquest day/month dates and ordinary pagination", () => {
    const page = parseArtquestDirectory(`<div class="landing-page-item pt-opportunity"><h5><a href="/opportunity/test/">Test Residency</a></h5></div>
      <div class="pagination"><a href="?pg=2">Next</a></div>`, "https://artquest.org.uk/opportunities/");
    expect(page.nextPage).toBe("https://artquest.org.uk/opportunities/?pg=2");
    const item = parseArtquestArticle(`<h1 class="opp-title">Test Residency</h1><main><article><p class="deadline">Deadline: 05/01/2027</p>
      <p><strong>Website: </strong><a href="https://studio.example/apply">Apply</a></p></article></main>`, page.entries[0]);
    expect(item.deadline?.date).toBe("2027-01-05");
    expect(item.deadline?.rawText).toBe("05/01/2027");
  });

  it("marks directory profiles and ACA samples so neither can become a current call", () => {
    const page = parseChinaDirectory(`<h1>Residencies</h1><a href="/residencies/studio">Studio</a><a href="/residencies/sign_up">Register</a>`);
    expect(page.entries).toHaveLength(1);
    const item = parseChinaArticle(`<section class="main"><h1>Studio</h1><p>Open call for 2021.</p></section>`, page.entries[0]);
    expect(item.kind).toBe("program_profile");
    expect(item.deadline).toBeNull();
    const sample = parseAcaArticle(`<main><h1>Sample Open Call</h1><article class="node--type-open-call"><div class="node__content">
      <div class="field-pseudo-field"><a href="/directory/organizations/sample">Artist Communities Alliance SAMPLE</a></div></div></article></main>`,
    { ...entry, sourceUrl: "https://artistcommunities.org/directory/open-calls/sample-open-call" });
    expect(sample.reviewFlags).toContain("example_listing_not_a_real_call");
  });

  it("reads only Creative West residency cards, host location and explicit application links", () => {
    const pageUrl = "https://opportunities.wearecreativewest.org/search?sort=deadline_asc&opportunity_type=RESIDENCY";
    const page = parseCreativeWestDirectory(`<main><a href="/opportunity/12345/CAFE"><div data-slot="badge">Residencies</div>
      <div class="font-medium">Studio Residency</div><span>Deadline: 11:59 p.m. PST Jan. 5, 2027</span></a><a href="/opportunity/999/ZAPP"><div data-slot="badge">Exhibition</div></a><button>Next</button></main>`, pageUrl);
    expect(page.entries).toHaveLength(1);
    expect(page.nextPage).toContain("page=2");
    const item = parseCreativeWestArticle(`<main><h1>Studio Residency</h1><div><p>Friday Harbor, Washington</p></div>
      <h2>Contact Information</h2><div><a href="https://studio.example/">Studio Host</a></div>
      <span>Deadline: 11:59 p.m. PST Jan. 5, 2027</span><a href="https://artist.callforentry.org/agreetoterms.php?ID=12345">Apply on CaFÉ™</a></main>`, page.entries[0]);
    expect(item.hostName).toBe("Studio Host");
    expect(item.destinationCountries).toEqual(["United States"]);
    expect(item.deadline?.date).toBe("2027-01-05");
    expect(item.deadline?.rawText).toContain("11:59 p.m. PST");
    expect(item.officialLinkCandidates[0]).toContain("ID=12345");
    const ambiguous = parseCreativeWestArticle(`<main><h1>Studio Residency</h1><div><p>Tbilisi, Georgia</p></div><h2>Contact Information</h2><div></div></main>`, page.entries[0]);
    expect(ambiguous.destinationCountries).toEqual([]);
    expect(ambiguous.deadline?.date).toBe("2027-01-05");
    expect(ambiguous.discoveryUrl).toBe(pageUrl);
    const closed = parseCreativeWestArticle(`<main><h1>Studio Residency</h1><div></div><h2>Contact Information</h2></main>`, { ...page.entries[0], closed: true });
    expect(closed.reviewFlags).toContain("source_call_closed");
    expect(() => sourceNextPage("creative_west", "/search?sort=deadline_asc&opportunity_type=JOBS", pageUrl)).toThrow();
  });

  it("retains RU historical deadlines without presenting explicitly past calls as open", () => {
    const item = parseRuArticle(`<h1>PAST – Artist Residency</h1><div class="elementor-widget-theme-post-content">
      Application Deadline: Sunday, January 19, 2025, at 11:59 PM EST Notifications: Monday, February 3.</div>`,
    { ...entry, sourceUrl: "https://residencyunlimited.org/programs/past-call/" });
    expect(item.deadline?.date).toBe("2025-01-19");
    expect(item.deadline?.rawText).not.toContain("Notifications");
    expect(item.reviewFlags).toContain("source_call_closed");
  });

  it("keeps public listing evidence when an Artquest detail is inaccessible, without marking it verified", async () => {
    const result = await collectSource("artquest", { readPage: async (url) => {
      if (url.includes("/opportunity/")) throw new Error("Source returned HTTP 403");
      return `<div class="landing-page-item pt-opportunity"><h5><a href="/opportunity/test-residency/">Test Residency</a></h5>
        <p class="deadline">Deadline: 05/01/2027</p><p class="website"><a href="https://studio.example/apply">Website</a></p></div>`;
    } });
    expect(result.listingOnly).toBe(1);
    expect(result.items[0].discoveryUrl).toBe("https://artquest.org.uk/opportunities/");
    expect(result.items[0].deadline?.date).toBe("2027-01-05");
    expect(result.items[0].bodyText).toBe("");
    expect(result.items[0].reviewFlags).toContain("source_detail_unavailable");
    expect(result.errors).toHaveLength(1);
  });

  it("keeps culture360 active filters and separates country tags from host destinations", () => {
    const pageUrl = "https://culture360.asef.org/opportunities/?category=Residencies&only_active=on";
    const page = parseCulture360Directory(`<div class="c360-card-opportunity"><h3><a href="/opportunities/test-residency/">Test Residency</a></h3></div>`, pageUrl);
    const item = parseCulture360Article(`<p class="item-header-border">deadline: 05 Jan 2027</p><article><h1 class="page-item-title">Test Residency</h1>
      <p>Website</p><ul><li><a href="https://host.example/apply">Apply</a></li></ul><a href="/countries/germany/">Germany</a><a href="/disciplines/new-media/">New Media</a></article>`, page.entries[0]);
    expect(item.deadline?.date).toBe("2027-01-05");
    expect(item.sourceLocationLabels).toEqual(["Germany"]);
    expect(item.destinationCountries).toEqual([]);
    expect(item.sourceDisciplines).toEqual(["New Media"]);
    expect(() => sourceNextPage("culture360", "/opportunities/?page=2", pageUrl)).toThrow();
  });

  it("does not treat e-flux publication dates or institutional addresses as application facts", () => {
    const page = parseEfluxDirectory('<a href="/announcements/12345/test-residency">Test Residency</a>');
    const item = parseEfluxArticle(`<h1 class="article__header-title">Test Residency</h1><h2 class="article__header-clients">Art Museum</h2>
      <time>December 1, 2026</time><article class="announcement"><div class="article__body">Application deadline: January 5, 2027. <a href="https://museum.example/call">Apply</a></div></article>`, page.entries[0]);
    expect(item.deadline?.date).toBe("2027-01-05");
    expect(item.destinationCountries).toEqual([]);
    expect(item.reviewFlags).toContain("announcement_requires_call_verification");
  });
});
