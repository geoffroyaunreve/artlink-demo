import { load } from "cheerio";
import { collectionReviewFlags, suggestDimensions } from "@/modules/collection/classify";
import {
  canonicalSourceUrl,
  collectionItemSchema,
  sourceDateOnly,
  type CollectionItem,
  type CollectionSource,
  type SourceEntry,
} from "@/modules/collection/schemas";

const origin = "https://on-the-move.org";
export const collectionSources = {
  on_the_move_rss: `${origin}/feed`,
  on_the_move_directory: `${origin}/news`,
} satisfies Record<CollectionSource, string>;

function text(value: string) {
  return load(value).text().replace(/\s+/gu, " ").trim();
}

export function parseRss(xml: string): SourceEntry[] {
  const $ = load(xml, { xmlMode: true });
  if (!$('rss > channel').length) throw new Error("Expected an RSS channel, not an error or challenge page");
  return $("item").toArray().flatMap((element) => {
    const item = $(element);
    try {
      return [{
        sourceUrl: canonicalSourceUrl(item.find("link").text().trim()),
        title: text(item.find("title").text()).replace(/^\[News\]\s*/u, ""),
        sourceCategories: [],
      }];
    } catch {
      // The feed also contains /about/our-news articles, which are not calls.
      return [];
    }
  });
}

export function parseDirectory(html: string, pageUrl: string) {
  const $ = load(html);
  const rows = $("main li.list.m-flex-nowrap");
  if (!rows.length) throw new Error("Directory markup changed or no entries were returned");
  const entries: SourceEntry[] = [];
  rows.each((_, element) => {
    const row = $(element);
    const sourceCategories = row.find(".list_meta_news-type").text().split("/").map((value) => value.trim()).filter(Boolean);
    if (!sourceCategories.includes("Residencies")) return;
    entries.push({
      sourceUrl: canonicalSourceUrl(row.find("a.list-link").attr("href") ?? ""),
      title: row.find(".block-title").text().trim(),
      sourceCategories,
    });
  });
  const href = $(".pager__item--next a, a[rel='next']").first().attr("href");
  let nextPage: string | null = null;
  if (href) {
    const next = new URL(href, pageUrl);
    if (next.origin !== origin || next.pathname !== "/news" || !/^\?page=\d+$/u.test(next.search)) {
      throw new Error("Unexpected directory pagination URL");
    }
    nextPage = next.href;
  }
  return { entries, nextPage };
}

export function parseArticle(html: string, entry: SourceEntry): CollectionItem {
  const $ = load(html);
  const title = text($("main h1").first().text());
  if (!title || !$("main .region-content").length) throw new Error("Opportunity detail markup changed");
  const body = $("main .field--name-body").first();
  const content = body.length ? body : $("main .region-content").first();
  content.find("script, style, iframe, svg, .sharethis-wrapper").remove();
  const strings = (selector: string) => [...new Set($(selector).toArray().map((element) => text($(element).text())).filter(Boolean))];
  const sourceDisciplines = strings("main .view-display-id-artform a");
  const sourceCategories = strings("main .views-field-field-category .field-content");
  const deadlineElement = $("main .region-content .deadline time").first();
  const rawDeadline = text(deadlineElement.text() || content.find("time").first().text());
  const officialLinkCandidates = [...new Set($("main a[href]").toArray().flatMap((element) => {
    const link = $(element);
    if (!/more info.*apply|more information.*apply/iu.test(link.text())) return [];
    try {
      const url = new URL(link.attr("href") ?? "");
      return url.protocol === "https:" && url.hostname !== "on-the-move.org" ? [url.href] : [];
    } catch { return []; }
  }))];
  const item = {
    schemaVersion: 1 as const,
    sourceUrl: canonicalSourceUrl(entry.sourceUrl),
    title,
    sourceCategories: sourceCategories.length ? sourceCategories : entry.sourceCategories,
    sourceDisciplines,
    destinationCountries: strings("main .view-display-id-country_list a"),
    applicantTypes: strings("main .view-display-id-open_for .field-content"),
    mobility: strings("main aside [class^='meta-mtype--']"),
    bodyText: text(content.html() ?? "").slice(0, 20000),
    officialLinkCandidates,
    // Aggregator datetime attributes often use a synthetic noon. Preserve only
    // the human-readable date; never assert that it is an official timestamp.
    deadline: rawDeadline ? { rawText: rawDeadline, date: sourceDateOnly(rawDeadline), precision: "date_only" as const } : null,
    suggestions: suggestDimensions(title, sourceDisciplines),
    fundingType: "unknown" as const,
    applicationFeeStatus: "unknown" as const,
    accommodationStatus: "unknown" as const,
    acceptsInternational: null,
  };
  return collectionItemSchema.parse({ ...item, reviewFlags: collectionReviewFlags(item) });
}

export async function fetchSourcePage(url: string): Promise<string> {
  const target = new URL(url);
  if (target.origin !== origin || !(/^(?:\/feed|\/news(?:\/[a-z0-9-]+)?)$/u.test(target.pathname))) {
    throw new Error("Collection only fetches the configured On the Move host and paths");
  }
  const response = await fetch(target, {
    signal: AbortSignal.timeout(15000),
    redirect: "error",
    headers: { "User-Agent": "ResidencyLabCatalog/1.0", Accept: "text/html, application/rss+xml" },
  });
  if (!response.ok) throw new Error(`Source returned HTTP ${response.status}`);
  if (!/text\/html|application\/(?:rss\+)?xml|text\/xml/iu.test(response.headers.get("content-type") ?? "")) {
    throw new Error("Unexpected source content type");
  }
  const reader = response.body?.getReader();
  if (!reader) throw new Error("Source returned an empty body");
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > 2_000_000) { await reader.cancel(); throw new Error("Source document exceeds 2 MB"); }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}
