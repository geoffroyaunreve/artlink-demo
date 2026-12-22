import { load } from "cheerio";
import { sourceCandidate } from "@/modules/collection/directories";
import { blockText, cleanText, dateEvidence, externalLinks, tableValue } from "@/modules/collection/parsing";
import { sourceDateOnly, type SourceEntry } from "@/modules/collection/schemas";
import { canonicalCollectionUrl, sourceNextPage } from "@/modules/collection/sources";

export function parseResArtisDirectory(html: string) {
  const $ = load(html);
  const rows = $("main article.open_call");
  if (!rows.length) throw new Error("Res Artis open-call listing is inaccessible or changed");
  const entries: SourceEntry[] = rows.toArray().map((element) => {
    const row = $(element);
    const link = row.find("h2 a").first();
    const metadata = cleanText(row.find("dt").text());
    const country = metadata.match(/Country:\s*(.+)$/u)?.[1];
    return { sourceUrl: canonicalCollectionUrl("res_artis", link.attr("href") ?? ""),
      title: cleanText(link.text()), sourceCategories: ["Residencies"],
      destinationCountries: country && !/^(?:global|online)$/iu.test(country) ? [country] : [],
      deadline: dateEvidence(metadata.match(/Deadline:\s*(.*?)\s*Country:/u)?.[1] ?? "") };
  });
  // The page's own public FacetWP metadata can advertise more rows than its
  // server-rendered cards. Do not fabricate an API or call this complete.
  const total = Number(html.match(/"total_rows":(\d+)/u)?.[1] ?? entries.length);
  const unique = new Set(entries.map((entry) => entry.sourceUrl)).size;
  const warning = total > unique ? `Res Artis coverage is partial: public HTML exposes ${unique} of ${total} advertised calls` : undefined;
  return { entries, nextPage: null, warning };
}

export function parseResArtisArticle(html: string, entry: SourceEntry) {
  const $ = load(html);
  const article = $("article.open_call").first();
  const title = cleanText($("h1.entry-title").first().text());
  const content = article.find(".entry-content");
  if (!title || !content.length) throw new Error("Res Artis detail markup changed");
  article.find("script,style,iframe,form,svg").remove();
  const value = (label: string) => cleanText(article.find("h5").filter((_, element) => cleanText($(element).text()) === label).first().next("span").text());
  const deadline = dateEvidence(value("Application deadline")) ?? entry.deadline ?? null;
  const country = value("Location");
  const related = article.find('a[href^="https://resartis.org/listings/"]');
  const names = [...new Set(related.toArray().map((element) => cleanText($(element).text())).filter(Boolean))];
  const conflict = Boolean(deadline?.date && (
    /\bdeadline\s*:?\s*rolling\b|\bno application deadline\b/iu.test(content.text())
    || (entry.deadline?.date && entry.deadline.date !== deadline.date)
  ));
  return sourceCandidate(entry, { title, kind: "open_call", ...(names.length === 1 ? { hostName: names[0], programName: names[0] } : {}),
    destinationCountries: country && !/^(?:global|online)$/iu.test(country) ? [country] : entry.destinationCountries ?? [],
    bodyText: blockText($, content).slice(0, 20000), deadline,
    officialLinkCandidates: externalLinks($, "article.open_call a[href]", entry.sourceUrl),
    reviewFlags: conflict ? ["source_deadline_conflict"] : [] });
}

export function parseAirJDirectory(html: string, pageUrl: string) {
  const $ = load(html);
  const links = $('.list_01 a[href*="/en/program/"]');
  if (!links.length) throw new Error("AIR_J call listing is inaccessible or changed");
  const entries: SourceEntry[] = links.toArray().map((element) => {
    const link = $(element);
    return { sourceUrl: canonicalCollectionUrl("air_j", link.attr("href") ?? ""),
      title: cleanText(link.find("h3,h4,.ttl").first().text() || link.text()).slice(0, 1000), sourceCategories: ["Residencies"] };
  });
  return { entries, nextPage: sourceNextPage("air_j", $("a.next").first().attr("href"), pageUrl) };
}

export function parseAirJArticle(html: string, entry: SourceEntry) {
  const $ = load(html);
  const article = $("article.program_detail_area");
  const title = cleanText(article.find("h2").first().text());
  if (!title || !article.find("th").length) throw new Error("AIR_J call detail markup changed");
  article.find("script,style,iframe,form,svg").remove();
  const program = cleanText(tableValue($, "Program").text());
  const period = cleanText(tableValue($, "Application period").text());
  const dates = [...period.matchAll(/[A-Za-z]+\.?\s+\d{1,2},\s+\d{4}/gu)].map((match) => sourceDateOnly(match[0]));
  const location = cleanText(tableValue($, "Residency location").text());
  const disciplines = cleanText(article.find("p").filter((_, element) => cleanText($(element).clone().children().remove().end().text()) === "Art genres").first().find("span").text())
    .split(/\s*,\s*/u).filter(Boolean);
  return sourceCandidate(entry, { title, kind: "open_call", ...(program ? { hostName: program, programName: program } : {}),
    ...(dates.length === 2 && dates[0] ? { applicationStartDate: dates[0] } : {}),
    sourceLocationLabels: location ? [location] : [],
    destinationCountries: /\bJapan\b/u.test(location) ? ["Japan"] : [], sourceDisciplines: disciplines,
    bodyText: cleanText(article.text()).slice(0, 20000),
    officialLinkCandidates: externalLinks($, "article.program_detail_area td a[href]", entry.sourceUrl),
    deadline: period ? { rawText: period, date: dates.length === 2 ? dates[1] : null, precision: dates.length === 2 ? "date_only" : "ambiguous" } : null });
}

export function parseChinaDirectory(html: string) {
  const $ = load(html);
  const links = $('a[href^="/residencies/"]').filter((_, element) => {
    const href = $(element).attr("href") ?? "";
    return /^\/residencies\/[a-z0-9-]+\/?$/u.test(href);
  });
  if (!links.length || cleanText($("h1").text()) !== "Residencies") throw new Error("China Residencies directory markup changed");
  return { entries: links.toArray().map((element) => ({
    sourceUrl: canonicalCollectionUrl("china_residencies", $(element).attr("href")!),
    title: cleanText($(element).text()), sourceCategories: ["Residency profiles"],
  })), nextPage: null };
}

export function parseChinaArticle(html: string, entry: SourceEntry) {
  const $ = load(html);
  const content = $("section.main").first();
  const title = cleanText(content.find("h1").text());
  if (!title) throw new Error("China Residencies profile markup changed");
  content.find("script,style,iframe,form,svg,.gallery").remove();
  return sourceCandidate(entry, { title, kind: "program_profile", programName: title,
    bodyText: cleanText(content.text()).slice(0, 20000),
    officialLinkCandidates: externalLinks($, 'section.main a[target="_blank"][href]', entry.sourceUrl),
    reviewFlags: ["program_profile_not_open_call"] });
}
