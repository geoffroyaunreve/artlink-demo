import { load } from "cheerio";
import { sourceCandidate } from "@/modules/collection/directories";
import { cleanText, externalLinks } from "@/modules/collection/parsing";
import { sourceDateOnly, type SourceEntry } from "@/modules/collection/schemas";
import { canonicalCollectionUrl, sourceNextPage } from "@/modules/collection/sources";

const usStates = new Set(("Alabama|Alaska|Arizona|Arkansas|California|Colorado|Connecticut|Delaware|Florida|Georgia|Hawaii|Idaho|Illinois|Indiana|Iowa|Kansas|Kentucky|Louisiana|Maine|Maryland|Massachusetts|Michigan|Minnesota|Mississippi|Missouri|Montana|Nebraska|Nevada|New Hampshire|New Jersey|New Mexico|New York|North Carolina|North Dakota|Ohio|Oklahoma|Oregon|Pennsylvania|Rhode Island|South Carolina|South Dakota|Tennessee|Texas|Utah|Vermont|Virginia|Washington|West Virginia|Wisconsin|Wyoming|District of Columbia").split("|"));

// A supported, explicit CaFÉ deadline format. Other prose stays date-only;
// neither the directory date nor a missing time is silently promoted to 23:59.
export function creativeWestExactDeadline(body: string) {
  const match = body.match(/\b(?:application deadline is|application deadline:)\s*(\d{1,2})\/(\d{1,2})\/(20\d{2}),?\s*11:59\s*pm\s+Pacific Time\b/iu);
  if (!match) return null;
  const date = `${match[3]}-${match[1].padStart(2, "0")}-${match[2].padStart(2, "0")}`;
  if (!sourceDateOnly(date)) return null;
  const timezone = "America/Los_Angeles";
  const offset = new Intl.DateTimeFormat("en-US", { timeZone: timezone, timeZoneName: "longOffset" })
    .formatToParts(new Date(`${date}T12:00:00Z`)).find((part) => part.type === "timeZoneName")?.value.replace("GMT", "");
  if (!offset || !/^[+-]\d{2}:\d{2}$/u.test(offset)) return null;
  return { rawText: match[0], date, precision: "exact_timestamp" as const,
    at: new Date(`${date}T23:59:00${offset}`).toISOString(), timezone };
}

export function parseCreativeWestDirectory(html: string, pageUrl: string) {
  const $ = load(html);
  const links = $('main a[href^="/opportunity/"]');
  if (!links.length) throw new Error("Creative West public results did not render");
  const entries: SourceEntry[] = links.toArray().flatMap((element) => {
    const link = $(element);
    if (cleanText(link.find('[data-slot="badge"]').first().text()) !== "Residencies") return [];
    const rawDeadline = cleanText(link.find("span").filter((_, element) => /^Deadline\s*:|^Deadline passed$/u.test(cleanText($(element).text()))).first().text());
    const rawDate = rawDeadline.match(/[A-Za-z]+\.?\s+\d{1,2},\s+\d{4}/u)?.[0];
    return [{ sourceUrl: canonicalCollectionUrl("creative_west", link.attr("href") ?? ""),
      title: cleanText(link.find(".font-medium").first().text()), sourceCategories: ["Residencies"], discoveryUrl: pageUrl,
      deadline: rawDeadline ? { rawText: rawDeadline, date: rawDate ? sourceDateOnly(rawDate) : null, precision: "date_only" as const } : null,
      closed: rawDeadline === "Deadline passed" }];
  });
  const next = $("button").filter((_, element) => cleanText($(element).text()) === "Next").first();
  let nextPage: string | null = null;
  if (next.length && next.attr("disabled") === undefined) {
    const url = new URL(pageUrl);
    url.searchParams.delete("__clerk_synced");
    url.searchParams.set("page", String(Number(url.searchParams.get("page") ?? "1") + 1));
    nextPage = sourceNextPage("creative_west", url.href, pageUrl);
  }
  if (!entries.length) throw new Error("Creative West residency category contract changed");
  return { entries, nextPage };
}

export function parseCreativeWestArticle(html: string, entry: SourceEntry) {
  const $ = load(html);
  const main = $("main");
  const heading = main.find("h1").first();
  const title = cleanText(heading.text());
  if (!title || !main.find("h2").length) throw new Error("Creative West opportunity detail did not render");
  const location = cleanText(heading.next().find("p").first().text());
  const region = location.split(",").at(-1)?.trim() ?? "";
  // Georgia can be a country or a US state in this unqualified display field.
  const country = region === "Georgia" ? null : usStates.has(region) || region === "USA" ? "United States" : region;
  const contact = main.find("h2").filter((_, element) => cleanText($(element).text()) === "Contact Information").first().next();
  const hostName = cleanText(contact.find('a[href^="https://"]').first().text());
  const rawDeadline = cleanText(main.find("span").filter((_, element) => /^Deadline\s*:/u.test(cleanText($(element).text()))).first().text());
  const rawDate = rawDeadline.match(/[A-Za-z]+\.?\s+\d{1,2},\s+\d{4}/u)?.[0];
  const detailDate = rawDate ? sourceDateOnly(rawDate) : null;
  const apply = main.find("a[href]").filter((_, element) => /^Apply on /u.test(cleanText($(element).text())));
  const preferred = apply.toArray().map((element) => $(element).attr("href")!).filter((url) => url.startsWith("https://"));
  const contactLinks = contact.find('a[href^="https://"]').toArray().map((element) => $(element).attr("href")!);
  main.find("script,style,iframe,form,svg,nav,header,footer").remove();
  // Keep section boundaries when React renders adjacent headings and blocks.
  main.find("h2,h3,p,li").each((_, element) => { $(element).before(" ").after(" "); });
  const bodyText = cleanText(main.text()).slice(0, 20000);
  const exactDeadline = creativeWestExactDeadline(bodyText);
  return sourceCandidate(entry, { title, kind: "open_call", ...(hostName ? { hostName } : {}),
    sourceLocationLabels: location ? [location] : [], destinationCountries: country ? [country] : [],
    // The public list renders dates before the detail's client-only date widget.
    // Preserve that evidence and its discovery URL instead of discarding it.
    deadline: exactDeadline ?? (rawDeadline ? { rawText: rawDeadline, date: detailDate, precision: "date_only" } : entry.deadline ?? null),
    officialLinkCandidates: [...new Set([...preferred, ...contactLinks])],
    bodyText,
    reviewFlags: detailDate && entry.deadline?.date && detailDate !== entry.deadline.date ? ["source_deadline_conflict"] : [] });
}

export function parseRuDirectory(html: string) {
  const $ = load(html);
  const links = $('a[href^="https://residencyunlimited.org/programs/"]').filter((_, element) => $(element).attr("href") !== "https://residencyunlimited.org/programs/");
  if (!links.length) throw new Error("Residency Unlimited open-call archive markup changed");
  return { entries: links.toArray().map((element) => ({ sourceUrl: canonicalCollectionUrl("residency_unlimited", $(element).attr("href")!),
    title: cleanText($(element).text() || $(element).find("img").attr("alt") || "Residency Unlimited archived call"), sourceCategories: [] })), nextPage: null };
}

export function parseRuArticle(html: string, entry: SourceEntry) {
  const $ = load(html);
  const title = cleanText($("h1").first().text());
  const content = $(".elementor-widget-theme-post-content").first();
  if (!title || !content.length) throw new Error("Residency Unlimited call detail markup changed");
  content.find("script,style,iframe,form,svg").remove();
  const bodyText = cleanText(content.text());
  const rawDeadline = bodyText.match(/Application Deadline:\s*(?:[A-Za-z]+,\s*)?([A-Za-z]+\s+\d{1,2},\s+\d{4})(?:,\s*(?:at\s*)?\d{1,2}:\d{2}\s*(?:AM|PM)\s*[A-Z]{2,5})?/u);
  return sourceCandidate(entry, { title, kind: "open_call", bodyText: bodyText.slice(0, 20000),
    deadline: rawDeadline ? { rawText: rawDeadline[0], date: sourceDateOnly(rawDeadline[1]), precision: "date_only" } : null,
    officialLinkCandidates: externalLinks($, ".elementor-widget-theme-post-content a[href]", entry.sourceUrl),
    reviewFlags: /^PAST\b|\bCLOSED\b/iu.test(title) ? ["source_call_closed"] : [] });
}
