import { load, type CheerioAPI } from "cheerio";
import { collectionReviewFlags, suggestDimensions } from "@/modules/collection/classify";
import { collectionItemSchema, sourceDateOnly, type CollectionItem, type SourceEntry } from "@/modules/collection/schemas";
import { canonicalCollectionUrl, sourceNextPage } from "@/modules/collection/sources";
import { blockText } from "@/modules/collection/parsing";
import { extractSourceDetails } from "@/modules/collection/details";

function clean(value: string) { return value.replace(/\s+/gu, " ").trim(); }
function texts($: CheerioAPI, selector: string) {
  return [...new Set($(selector).toArray().map((element) => clean($(element).text())).filter(Boolean))];
}
function links($: CheerioAPI, selector: string, sourceUrl: string) {
  const source = new URL(sourceUrl);
  return [...new Set($(selector).toArray().flatMap((element) => {
    try {
      const url = new URL($(element).attr("href") ?? "", source);
      return url.protocol === "https:" && !url.username && !url.password && url.origin !== source.origin ? [url.href] : [];
    } catch { return []; }
  }))];
}
export function sourceCandidate(entry: SourceEntry, values: Partial<CollectionItem>): CollectionItem {
  const item = {
    schemaVersion: 1 as const, sourceUrl: entry.sourceUrl, title: entry.title,
    sourceCategories: entry.sourceCategories, sourceDisciplines: [],
    destinationCountries: entry.destinationCountries ?? [], applicantTypes: [], mobility: [],
    ...(entry.discoveryUrl ? { discoveryUrl: entry.discoveryUrl } : {}),
    bodyText: "", officialLinkCandidates: entry.officialLinkCandidates ?? [], deadline: entry.deadline ?? null,
    fundingType: "unknown" as const, applicationFeeStatus: "unknown" as const,
    accommodationStatus: "unknown" as const, acceptsInternational: null,
    ...values,
  };
  return collectionItemSchema.parse({ ...item, suggestions: suggestDimensions(item.title, item.sourceDisciplines, item.bodyText, item.sourceCategories, item.sourceUrl),
    details: values.details ?? extractSourceDetails(item.bodyText, item.sourceUrl),
    reviewFlags: [...collectionReviewFlags(item), ...(entry.closed ? ["source_call_closed"] : []), ...(values.reviewFlags ?? [])] });
}

export function parseAcaDirectory(html: string, pageUrl: string) {
  const $ = load(html);
  const rows = $("main table.views-table tbody tr");
  if (!rows.length) throw new Error("ACA directory markup changed or access was denied");
  const entries = rows.toArray().map((element) => {
    const row = $(element);
    const link = row.find("td.views-field-title a").first();
    const destination = clean(row.find("td.views-field-field-residency-address-administrative-area").text());
    return {
      sourceUrl: canonicalCollectionUrl("artist_communities", link.attr("href") ?? ""),
      title: clean(link.text()), sourceCategories: ["Residencies"],
      // This is the residency address column, never the applicant residence field.
      destinationCountries: destination ? [destination.split(",").at(-1)!.trim()] : [],
    };
  });
  const source = new URL(pageUrl).pathname === "/directory/ongoing-open-calls" ? "artist_communities_ongoing" : "artist_communities";
  return { entries, nextPage: sourceNextPage(source, $(".pager__item--next a").first().attr("href"), pageUrl) };
}

export function parseAcaArticle(html: string, entry: SourceEntry) {
  const $ = load(html);
  const content = $("main article.node--type-open-call .node__content").first();
  const title = clean($("main h1").first().text());
  if (!title || !content.length) throw new Error("ACA detail markup changed");
  content.find("script,style,iframe,form,svg").remove();
  const hostName = clean(content.find('.field-pseudo-field a[href^="/directory/organizations/"]').first().text());
  const programName = clean(content.find(".field--name-field-associated-residency .field__item a").first().text());
  const rawText = clean(content.find(".field--name-field-deadline time").first().text());
  return sourceCandidate(entry, {
    title, ...(hostName ? { hostName } : {}), ...(programName ? { programName } : {}),
    sourceDisciplines: texts($, "main .field--name-field-discipline .field__item"),
    bodyText: blockText($, content).slice(0, 20000),
    officialLinkCandidates: links($, "main .field--name-field-application-url a[href]", entry.sourceUrl),
    deadline: rawText ? { rawText, date: sourceDateOnly(rawText), precision: "date_only" } : null,
    reviewFlags: /\bSAMPLE\b/u.test(hostName) || /^Sample Open Call$/iu.test(title) ? ["example_listing_not_a_real_call"] : [],
  });
}

export function parseTransArtistsDirectory(html: string, pageUrl: string) {
  const $ = load(html);
  const entries: SourceEntry[] = [];
  // Only the call listing, not the separate editorial news archive.
  $('table h2 a[href*="/en/news/"]').each((_, element) => {
    const link = $(element);
    entries.push({ sourceUrl: canonicalCollectionUrl("transartists", link.attr("href") ?? ""),
      title: clean(link.text()), sourceCategories: [] });
  });
  if (!entries.length) throw new Error("TransArtists calls markup changed or access was denied");
  return { entries, nextPage: sourceNextPage("transartists", $(".pager__item--next a").first().attr("href"), pageUrl) };
}

export function parseTransArtistsArticle(html: string, entry: SourceEntry) {
  const $ = load(html);
  const content = $("main article.node--type-news .field--name-field-body").first();
  const title = clean($("main h1").first().text());
  if (!title || !content.length) throw new Error("TransArtists detail markup changed");
  content.find("script,style,iframe,form,svg").remove();
  // Publication <time> is NOT an application deadline. Accept only an explicit
  // deadline sentence with one unambiguous date; conflicting dates stay unknown.
  const rawDates = [...new Set([...clean(content.text()).matchAll(/(?:deadline(?: for (?:applying|applications))?(?: is|:)?\s+)([A-Za-z]+\s+\d{1,2},\s+\d{4}|\d{1,2}\s+[A-Za-z]+\s+\d{4})/giu)].map((match) => match[1]))];
  const rawText = rawDates.length === 1 ? rawDates[0] : null;
  return sourceCandidate(entry, { title, bodyText: clean(content.text()).slice(0, 20000),
    officialLinkCandidates: links($, "main article.node--type-news .field--name-field-body a[href]", entry.sourceUrl),
    deadline: rawText ? { rawText, date: sourceDateOnly(rawText), precision: "date_only" } : null });
}

// NYFA currently denies automated access. These deliberately sparse parsers
// require a readable detail page; they never invent host, destination or date.
// A successful live contract check is still required before enabling publishing.
export function parseNyfaDirectory(html: string, pageUrl: string) {
  const $ = load(html);
  const entries: SourceEntry[] = [];
  $('main a[href*="/opportunities/opportunity-info/"]').each((_, element) => {
    const link = $(element);
    const title = clean(link.text());
    if (!title || /^(?:read more|view|details|learn more)$/iu.test(title)) return;
    entries.push({ sourceUrl: canonicalCollectionUrl("nyfa", link.attr("href") ?? ""), title, sourceCategories: [] });
  });
  if (!entries.length) throw new Error("NYFA is inaccessible or its public listing contract needs verification; no candidates saved");
  return { entries, nextPage: sourceNextPage("nyfa", $('main a[rel="next"]').first().attr("href"), pageUrl) };
}

export function parseNyfaArticle(html: string, entry: SourceEntry) {
  const $ = load(html);
  const title = clean($("main h1").first().text());
  const content = $("main").first();
  if (!title || title !== entry.title) throw new Error("NYFA detail title needs verification");
  content.find("script,style,iframe,form,svg,nav,header,footer").remove();
  // Keep NYFA as private discovery evidence until its live contract is checked.
  return sourceCandidate(entry, { title, bodyText: clean(content.text()).slice(0, 20000) });
}
