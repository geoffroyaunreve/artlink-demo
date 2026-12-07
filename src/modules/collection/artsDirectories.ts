import { load } from "cheerio";
import { sourceCandidate } from "@/modules/collection/directories";
import { cleanText, dateEvidence, externalLinks, ukDateEvidence } from "@/modules/collection/parsing";
import { sourceDateOnly, type SourceEntry } from "@/modules/collection/schemas";
import { canonicalCollectionUrl, sourceNextPage } from "@/modules/collection/sources";

export function parseArtConnectDirectory(html: string, pageUrl: string) {
  const $ = load(html);
  const links = $('a[href^="/opportunity/"]').filter((_, element) => !/^see more/iu.test(cleanText($(element).text())));
  if (!links.length || !/^Artist Residencies$/u.test(cleanText($("h1").text()))) throw new Error("ArtConnect residency listing markup changed");
  const entries: SourceEntry[] = links.toArray().map((element) => ({
    sourceUrl: canonicalCollectionUrl("artconnect", $(element).attr("href")!),
    title: cleanText($(element).text()), sourceCategories: ["Residencies"],
  }));
  return { entries, nextPage: sourceNextPage("artconnect", $('a[rel="next"]').first().attr("href"), pageUrl) };
}

export function parseArtConnectArticle(html: string, entry: SourceEntry) {
  const $ = load(html);
  const heading = $("h1").first();
  const title = cleanText(heading.text());
  const type = $('a[href="/opportunities?types=ART_RESIDENCY"]').first();
  if (!title || !type.length) throw new Error("ArtConnect detail is unavailable or is not a residency");
  const field = (label: string) => $("div").filter((_, element) => !$(element).children().length && cleanText($(element).text()) === label).first().next();
  const rawDate = cleanText(field("Deadline:").find("span").first().text());
  const rawDeadline = field("Deadline:").find("span").toArray().map((element) => cleanText($(element).text())).join(" ");
  const location = cleanText(field("Location:").text());
  const last = location.split(",").at(-1)?.trim();
  const country = last === "USA" ? "United States" : last === "UK" ? "United Kingdom" : last;
  const hostName = cleanText(heading.parents().eq(2).find('a[href^="/"]').first().text());
  const body = $("body").clone();
  body.find("script,style,iframe,form,svg,nav,header,footer").remove();
  return sourceCandidate(entry, { title, kind: "open_call", ...(hostName ? { hostName } : {}),
    sourceLocationLabels: location ? [location] : [], destinationCountries: country ? [country] : [],
    sourceDisciplines: field("Artistic fields:").find("a").toArray().map((element) => cleanText($(element).text())),
    bodyText: cleanText(body.text()).slice(0, 20000),
    deadline: rawDate ? { rawText: rawDeadline, date: sourceDateOnly(rawDate), precision: "date_only" } : null,
    // Only public hyperlinks. Apply buttons are not clicked to bypass membership.
    officialLinkCandidates: externalLinks($, 'a[href][target="_blank"]', entry.sourceUrl).filter((url) => !/(?:typeform|magazine\.artconnect|artconnect\.zendesk|mailchi\.mp)/u.test(new URL(url).hostname)),
  });
}

export function parseArtRabbitDirectory(html: string) {
  const $ = load(html);
  const rows = $(".artopp");
  if (!rows.length) throw new Error("ArtRabbit listing markup changed");
  const entries: SourceEntry[] = rows.toArray().flatMap((element) => {
    const row = $(element);
    if (!/^(?:Artist|Curator) in Residence(?:\s*\||$)/u.test(cleanText(row.find("h3").first().text()))) return [];
    const link = row.find("h2 a").first();
    return [{ sourceUrl: canonicalCollectionUrl("artrabbit", link.attr("href") ?? ""),
      title: cleanText(link.text()), sourceCategories: ["Residencies"] }];
  });
  return { entries, nextPage: null };
}

export function parseArtRabbitArticle(html: string, entry: SourceEntry) {
  const $ = load(html);
  const title = cleanText($("h1.b_large-heading").text());
  const body = $(".main .m_body-copy").first();
  if (!title || !body.length) throw new Error("ArtRabbit detail markup changed");
  body.find("script,style,iframe,form,svg").remove();
  const deadline = cleanText(body.find(".l_blue").filter((_, element) => /^Deadline\s/u.test(cleanText($(element).text()))).text()).replace(/^Deadline\s+/u, "");
  const hostName = cleanText(body.find(".l_black").text()).replace(/^Organiser:\s*/u, "");
  const location = cleanText(body.find(".l_nomarginp").filter((_, element) => /^Locations:/u.test(cleanText($(element).text()))).text()).replace(/^Locations:\s*/u, "");
  return sourceCandidate(entry, { title, kind: "open_call", ...(hostName ? { hostName } : {}),
    bodyText: cleanText(body.text()).slice(0, 20000), deadline: dateEvidence(deadline),
    officialLinkCandidates: externalLinks($, '.main .m_body-copy a.b_submit[href]', entry.sourceUrl),
    // Their location tags can describe the eligible audience, not the host city.
    sourceLocationLabels: location ? location.split(/,\s*/u) : [], destinationCountries: [],
    reviewFlags: ["source_location_role_needs_review"] });
}

export function parseArtquestDirectory(html: string, pageUrl: string) {
  const $ = load(html);
  const links = $(".landing-page-item.pt-opportunity h5 a");
  if (!links.length) throw new Error("Artquest opportunity listing markup changed");
  const entries: SourceEntry[] = links.toArray().map((element) => {
    const row = $(element).closest(".landing-page-item");
    return { sourceUrl: canonicalCollectionUrl("artquest", $(element).attr("href") ?? ""), title: cleanText($(element).text()), sourceCategories: [],
      discoveryUrl: pageUrl, deadline: ukDateEvidence(cleanText(row.find(".deadline").text()).replace(/^Deadline:\s*/u, "")),
      officialLinkCandidates: row.find('p.website a[href^="https://"]').toArray().map((anchor) => $(anchor).attr("href")!) };
  });
  const next = $(".pagination a").filter((_, element) => /^Next$/iu.test(cleanText($(element).text()))).first().attr("href");
  return { entries, nextPage: sourceNextPage("artquest", next, pageUrl) };
}

export function parseArtquestArticle(html: string, entry: SourceEntry) {
  const $ = load(html);
  const title = cleanText($("h1.opp-title").text());
  const body = $("main").first();
  if (!title || !body.length) throw new Error("Artquest opportunity detail markup changed");
  body.find("script,style,iframe,form,svg").remove();
  const rawText = cleanText(body.find("p.deadline").text()).replace(/^Deadline:\s*/u, "");
  return sourceCandidate(entry, { title, kind: "open_call", bodyText: cleanText(body.text()).slice(0, 20000),
    deadline: ukDateEvidence(rawText), officialLinkCandidates: externalLinks($, 'main article p:has(strong:contains("Website:")) a[href]', entry.sourceUrl) });
}
