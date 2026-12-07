import { load } from "cheerio";
import { sourceCandidate } from "@/modules/collection/directories";
import { cleanText, dateEvidence, externalLinks } from "@/modules/collection/parsing";
import type { SourceEntry } from "@/modules/collection/schemas";
import { canonicalCollectionUrl, sourceNextPage } from "@/modules/collection/sources";

export function parseEfluxDirectory(html: string) {
  const $ = load(html);
  const links = $('a[href]').filter((_, element) => /^\/announcements\/\d+\/[a-z0-9-]+\/?$/u.test($(element).attr("href") ?? "") && Boolean(cleanText($(element).text())));
  if (!links.length) throw new Error("e-flux announcement listing is inaccessible or changed");
  return { entries: links.toArray().map((element) => ({ sourceUrl: canonicalCollectionUrl("e_flux", $(element).attr("href")!),
    title: cleanText($(element).text()), sourceCategories: [] })), nextPage: null };
}

export function parseEfluxArticle(html: string, entry: SourceEntry) {
  const $ = load(html);
  const title = cleanText($("h1.article__header-title").text());
  const body = $("article.announcement .article__body").first();
  if (!title || !body.length) throw new Error("e-flux announcement detail markup changed");
  body.find("script,style,iframe,form,svg").remove();
  const hostName = cleanText($("h2.article__header-clients").text());
  const dates = [...cleanText(body.text()).matchAll(/application deadline\s*:?\s*([A-Za-z]+\s+\d{1,2},\s+\d{4}|\d{1,2}\s+[A-Za-z]+\s+\d{4})/giu)];
  return sourceCandidate(entry, { title, ...(hostName ? { hostName } : {}),
    bodyText: cleanText(body.text()).slice(0, 20000),
    deadline: dates.length === 1 ? dateEvidence(dates[0][1]) : null,
    officialLinkCandidates: externalLinks($, "article.announcement .article__body a[href]", entry.sourceUrl),
    // Institution addresses are not assumed to be the residency destination.
    destinationCountries: [], reviewFlags: ["announcement_requires_call_verification"] });
}

export function parseCulture360Directory(html: string, pageUrl: string) {
  const $ = load(html);
  const links = $(".c360-card-opportunity h3 a");
  if (!links.length) throw new Error("culture360 active residency listing is inaccessible or changed");
  const entries: SourceEntry[] = links.toArray().map((element) => ({ sourceUrl: canonicalCollectionUrl("culture360", $(element).attr("href") ?? ""),
    title: cleanText($(element).text()), sourceCategories: ["Residencies"] }));
  const next = $('a[rel="next"],a').filter((_, element) => cleanText($(element).text()) === "Next").first().attr("href");
  return { entries, nextPage: sourceNextPage("culture360", next, pageUrl) };
}

export function parseCulture360Article(html: string, entry: SourceEntry) {
  const $ = load(html);
  const title = cleanText($("h1.page-item-title").text());
  const body = $("article").first();
  if (!title || !body.length) throw new Error("culture360 opportunity detail markup changed");
  body.find("script,style,iframe,form,svg").remove();
  const raw = cleanText($(".item-header-border").first().text()).replace(/^deadline:\s*/iu, "");
  const fields = (path: string) => [...new Set(body.find(`a[href^="${path}"]`).toArray().map((element) => cleanText($(element).text())))];
  const website = body.find("p").filter((_, element) => cleanText($(element).text()) === "Website").first().next("ul");
  const applications = website.find('a[href^="https://"]').toArray().map((element) => $(element).attr("href")!);
  return sourceCandidate(entry, { title, kind: "open_call", bodyText: cleanText(body.text()).slice(0, 20000),
    deadline: dateEvidence(raw), officialLinkCandidates: applications,
    sourceDisciplines: fields("/disciplines/"), sourceLocationLabels: fields("/countries/"), destinationCountries: [],
    reviewFlags: ["source_location_role_needs_review"] });
}
