import { describe, expect, it } from "vitest";
import { parseAcaArticle, parseAcaDirectory, parseNyfaArticle, parseNyfaDirectory,
  parseTransArtistsArticle, parseTransArtistsDirectory } from "@/modules/collection/directories";
import { assertSourcePage, canonicalCollectionUrl } from "@/modules/collection/sources";
import { collectSource } from "@/modules/collection/service";

// Small synthetic contracts, never imported as catalog records.
const acaUrl = "https://artistcommunities.org/directory/open-calls/test-fellowship";
const acaIndex = `<main><table class="views-table"><tbody><tr>
  <td class="views-field-title">Museum | <a href="/directory/open-calls/test-fellowship">Wood Fellowship</a></td>
  <td class="views-field-field-residency-address-administrative-area">Pennsylvania, United States</td>
  </tr></tbody></table></main>`;
const acaArticle = `<main><h1>Wood Fellowship</h1><article class="node--type-open-call"><div class="node__content">
  <div class="field-pseudo-field"><a href="/directory/organizations/museum">Wood Museum</a></div>
  <div class="field--name-field-associated-residency"><div class="field__item"><a>Wood Residency</a></div></div>
  <div class="field--name-field-deadline"><time datetime="2027-01-04T12:00:00Z">January 4, 2027</time></div>
  <div class="field--name-field-country-of-residence">Japan</div>
  <div class="field--name-field-discipline"><div class="field__item">Photography</div></div>
  <div class="field--name-field-application-url"><a href="https://museum.example/apply">Apply</a></div>
  <script>untrusted()</script></div></article></main>`;
const taEntry = { sourceUrl: "https://www.transartists.org/en/news/wood-residency", title: "Wood Residency", sourceCategories: [] };
const taIndex = `<table><tr><td><h2><a href="/en/news/wood-residency">Wood Residency</a></h2></td></tr></table>`;
function taArticle(body: string) { return `<main><h1>Wood Residency</h1><article class="node--type-news">
  <div class="field--name-field-date-of-publication"><time>1 December 2026</time></div>
  <div class="field--name-field-body">${body}</div></article></main>`; }

describe("additional discovery sources", () => {
  it("canonicalizes source identities, preserves NYFA ids and rejects unregistered hosts or pagination", () => {
    expect(canonicalCollectionUrl("artist_communities", `${acaUrl}/?utm_source=test`)).toBe(acaUrl);
    const nyfa = "https://www.nyfa.org/opportunities/opportunity-info/?id=12345678-1234-1234-1234-123456789abc";
    expect(canonicalCollectionUrl("nyfa", `${nyfa}&utm_source=test`)).toBe(nyfa);
    for (const url of ["https://artistcommunities.org.evil.example/directory/open-calls/test", "https://user@artistcommunities.org/directory/open-calls/test"]) {
      expect(() => canonicalCollectionUrl("artist_communities", url)).toThrow();
    }
    expect(() => canonicalCollectionUrl("nyfa", `${nyfa}&id=another`)).toThrow();
    expect(() => assertSourcePage("transartists", "https://www.transartists.org/en/our-news")).toThrow();
    expect(() => assertSourcePage("artist_communities", "https://artistcommunities.org/directory/open-calls?redirect=elsewhere")).toThrow();
  });

  it("reads ACA destination separately from applicant country and ignores synthetic noon", () => {
    const entry = parseAcaDirectory(acaIndex, "https://artistcommunities.org/directory/open-calls").entries[0];
    const item = parseAcaArticle(acaArticle, entry);
    expect(item.hostName).toBe("Wood Museum");
    expect(item.programName).toBe("Wood Residency");
    expect(item.destinationCountries).toEqual(["United States"]);
    expect(item.deadline).toEqual({ rawText: "January 4, 2027", date: "2027-01-04", precision: "date_only" });
    expect(item.officialLinkCandidates).toEqual(["https://museum.example/apply"]);
    expect(item.bodyText).not.toContain("untrusted()");
    expect(item.accommodationStatus).toBe("unknown");
    expect(() => parseAcaDirectory("<h1>Just a moment</h1>", "https://artistcommunities.org/directory/open-calls")).toThrow();
  });

  it("reads TransArtists calls, never treating publication dates or conflicting deadline sentences as certain", () => {
    expect(parseTransArtistsDirectory(taIndex, "https://www.transartists.org/en/transartists-calls").entries).toEqual([taEntry]);
    expect(parseTransArtistsArticle(taArticle("A residency with no deadline supplied."), taEntry).deadline).toBeNull();
    const explicit = taArticle('The deadline for applying is <strong>January 25, 2027</strong>. <a href="https://host.example/apply">Apply</a>');
    expect(parseTransArtistsArticle(explicit, taEntry).deadline?.date).toBe("2027-01-25");
    expect(parseTransArtistsArticle(taArticle("Deadline: January 25, 2027. Deadline: January 26, 2027."), taEntry).deadline).toBeNull();
    expect(() => parseTransArtistsArticle("<html>Denied</html>", taEntry)).toThrow();
  });

  it("keeps NYFA access failures explicit and readable evidence private and incomplete", async () => {
    const result = await collectSource("nyfa", { readPage: async () => "<h1>Just a moment...</h1>" });
    expect(result.items).toEqual([]);
    expect(result.errors[0]).toContain("NYFA");
    const url = "https://www.nyfa.org/opportunities/opportunity-info/?id=12345678-1234-1234-1234-123456789abc";
    const entry = parseNyfaDirectory(`<main><a href="${url}">Test Residency</a></main>`, "https://www.nyfa.org/opportunities/").entries[0];
    const item = parseNyfaArticle("<main><h1>Test Residency</h1>Posted 12/01/2026</main>", entry);
    expect(item.deadline).toBeNull();
    expect(item.hostName).toBeUndefined();
    expect(item.destinationCountries).toEqual([]);
    expect(item.officialLinkCandidates).toEqual([]);
  });

  it("retains earlier pages when a later page fails and previews ACA through the shared service", async () => {
    const aca = await collectSource("artist_communities", { readPage: async (url) => url === acaUrl ? acaArticle : acaIndex });
    expect(aca.residencies).toBe(1);
    expect(aca.errors).toEqual([]);
    const partial = await collectSource("transartists", { readPage: async (url) => {
      if (url.endsWith("?page=1")) throw new Error("Source returned HTTP 503");
      return url === taEntry.sourceUrl ? taArticle("Artist residency.") : `${taIndex}<li class="pager__item--next"><a href="?page=1">Next</a></li>`;
    } });
    expect(partial.items).toHaveLength(1);
    expect(partial.errors).toEqual(["Source returned HTTP 503"]);
  });
});
