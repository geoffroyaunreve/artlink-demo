import { describe, expect, it, vi } from "vitest";
import { collectionReviewFlags, suggestDimensions } from "@/modules/collection/classify";
import { parseArticle, parseDirectory, parseRss } from "@/modules/collection/onTheMove";
import { canonicalSourceUrl, sourceDateOnly } from "@/modules/collection/schemas";
import { collectSource } from "@/modules/collection/service";

const sourceUrl = "https://on-the-move.org/news/photo-residency";
const entry = { sourceUrl, title: "Photography Residency", sourceCategories: ["Residencies"] };
// Synthetic markup tests the source contract; it is never imported as data.
const article = `<main><h1>Photography Residency 2027</h1>
  <div class="view-display-id-artform"><a>Visual Arts &amp; Design</a></div>
  <div class="view-display-id-country_list"><a>Italy</a><a>France</a></div>
  <div class="view-display-id-open_for"><span class="field-content">Individuals</span></div>
  <div class="region-content"><div class="field--name-body">
    <p>Accommodation is not provided. International experience is useful.</p>
    <a href="https://host.example/call">More info &amp; apply</a>
    <script>alert('not content')</script>
  </div><div class="deadline"><time datetime="2026-12-31T12:00:00Z">31 December 2026</time></div></div></main>`;

describe("non-AI source collection", () => {
  it("uses the RSS link, not a malformed GUID, and decodes nested HTML", () => {
    const xml = `<rss><channel><item><title>[News] &lt;a&gt;Photography &amp;amp; Art&lt;/a&gt;</title>
      <link>${sourceUrl}/?tracking=1</link><guid>broken-guid</guid></item>
      <item><title>Organisation news</title><link>https://on-the-move.org/about/our-news/update</link></item>
      </channel></rss>`;
    expect(parseRss(xml)).toEqual([{ sourceUrl, title: "Photography & Art", sourceCategories: [] }]);
    expect(() => parseRss("<html>One moment, please</html>")).toThrow("RSS");
    expect(() => canonicalSourceUrl("https://on-the-move.org.evil.example/news/call")).toThrow();
  });

  it("includes mixed residency categories and only follows ordinary pagination", () => {
    const html = `<main><li class="list m-flex-nowrap"><span class="block-title">A call</span>
      <div class="list_meta_news-type">Presenting Work / Residencies</div>
      <a class="list-link" href="/news/photo-residency"></a></li>
      <li class="list m-flex-nowrap"><div class="list_meta_news-type">Jobs</div></li>
      <li class="pager__item--next"><a href="?page=1">Next</a></li></main>`;
    const page = parseDirectory(html, "https://on-the-move.org/news");
    expect(page.entries).toHaveLength(1);
    expect(page.entries[0].sourceCategories).toEqual(["Presenting Work", "Residencies"]);
    expect(page.nextPage).toBe("https://on-the-move.org/news?page=1");
    expect(() => parseDirectory(html.replace("?page=1", "https://elsewhere.example/private"), "https://on-the-move.org/news")).toThrow();
    expect(() => parseDirectory("<main>Blocked</main>", "https://on-the-move.org/news")).toThrow();
  });

  it("extracts source dimensions but never promotes noon, keywords or negative claims into facts", () => {
    const item = parseArticle(article, entry);
    expect(item.destinationCountries).toEqual(["Italy", "France"]);
    expect(item.applicantTypes).toEqual(["Individuals"]);
    expect(item.officialLinkCandidates).toEqual(["https://host.example/call"]);
    expect(item.deadline).toEqual({ rawText: "31 December 2026", date: "2026-12-31", precision: "date_only" });
    expect(item.suggestions.disciplines).toContainEqual({ code: "photography", evidence: "Photography", method: "title_rule" });
    expect(item.accommodationStatus).toBe("unknown");
    expect(item.applicationFeeStatus).toBe("unknown");
    expect(item.acceptsInternational).toBeNull();
    expect(item.bodyText).not.toContain("alert");
    expect(item.reviewFlags).toContain("official_verification_required");
  });

  it("keeps uncertain dates and categories unasserted", () => {
    expect(sourceDateOnly("31 Feb 2026")).toBeNull();
    expect(sourceDateOnly("01 Dec 2026")).toBe("2026-12-01");
    expect(sourceDateOnly("31 Dec 2026, maybe extended")).toBeNull();
    const broad = suggestDimensions("A residency", ["Visual Arts & Design"]).disciplines;
    expect(broad).toEqual([{ code: "visual-arts-design", evidence: "Visual Arts & Design", method: "source_field" }]);
    expect(broad.some((item) => item.code === "painting")).toBe(false);
    expect(collectionReviewFlags({ ...entry, title: "Call for Residency Hosts", deadline: null, officialLinkCandidates: [] }))
      .toContain("host_call_not_artist_application");
  });

  it("can preview a repeatable source without a database and reports detail failures", async () => {
    const xml = `<rss><channel><item><title>A residency</title><link>${sourceUrl}</link></item>
      <item><title>Same item</title><link>${sourceUrl}?tracking=2</link></item></channel></rss>`;
    const readPage = vi.fn(async (url: string) => url.endsWith("/feed") ? xml : article);
    const result = await collectSource("on_the_move_rss", { readPage });
    expect(result.discovered).toBe(1);
    expect(result.residencies).toBe(1);
    expect(result.changed).toBe(0);
    expect(result.errors).toEqual([]);
    expect(readPage).toHaveBeenCalledTimes(2);

    const artistInResidence = await collectSource("on_the_move_rss", {
      readPage: async (url) => url.endsWith("/feed") ? xml : article.replace("Photography Residency 2027", "Artist-in-Residence Programme 2027"),
    });
    expect(artistInResidence.residencies).toBe(1);

    const failed = await collectSource("on_the_move_rss", {
      readPage: async (url) => url.endsWith("/feed") ? xml : "<html>Challenge</html>",
    });
    expect(failed.items).toEqual([]);
    expect(failed.errors).toHaveLength(1);
  });
});
