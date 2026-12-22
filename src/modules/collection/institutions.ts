import { load } from "cheerio";
import { sourceCandidate } from "@/modules/collection/directories";
import { cleanText, dateEvidence } from "@/modules/collection/parsing";
import { sourceDateOnly, type SourceEntry } from "@/modules/collection/schemas";
import { canonicalCollectionUrl } from "@/modules/collection/sources";

const residency = /\bresiden(?:cy|cies|ce)\b|\bartists?[- ]in[- ]residence\b/iu;
const closed = /\b(?:applications? (?:are |is )?closed|application deadline has passed|closed)\b/iu;

export function parseBanffDirectory(html: string) {
  const $ = load(html);
  const tiles = $("a[href^='/node/']:has(.programTileWrapper)");
  if (!tiles.length) throw new Error("Banff program tiles unavailable or changed");
  const entries = tiles.toArray().flatMap((element) => {
    const tile = $(element);
    const title = cleanText(tile.find(".embedTileTitle").text());
    if (!title || !residency.test(cleanText(tile.text()))) return [];
    return [{ sourceUrl: canonicalCollectionUrl("banff_centre", tile.attr("href")!), title,
      sourceCategories: ["Residencies"], closed: closed.test(cleanText(tile.text())) }];
  });
  return { entries, nextPage: null };
}

export function parseBanffArticle(html: string, entry: SourceEntry) {
  const $ = load(html);
  const body = $(".node--type-program").first();
  const title = cleanText(body.find("h1").first().text());
  if (!title || !body.length) throw new Error("Banff program detail unavailable or changed");
  body.find("script,style,iframe,form,svg").remove();
  const raw = cleanText(body.find(".deadlineDate").first().parent().text()).replace(/^Application Deadline\s*/iu, "");
  const bodyText = cleanText(body.text());
  return sourceCandidate(entry, { title, kind: "open_call", hostName: "Banff Centre", bodyText: bodyText.slice(0, 20000),
    deadline: dateEvidence(raw), sourceDisciplines: ["Visual Arts"],
    destinationCountries: /\bIn Person\b/iu.test(bodyText) ? ["Canada"] : [], officialLinkCandidates: [entry.sourceUrl],
    reviewFlags: ["new_institution_requires_review", ...(!entry.closed && closed.test(raw) ? ["source_call_closed"] : [])] });
}

export function parseHiapDirectory(html: string) {
  const $ = load(html);
  const grid = $("#content #block1 .column-container");
  if (!grid.length || cleanText($("#content h1").first().text()) !== "Open Calls") throw new Error("HIAP current call grid unavailable or changed");
  const entries = grid.find("a[href*='/open-call/']").toArray().flatMap((element) => {
    const link = $(element);
    const title = cleanText(link.find("h4").text() || link.text());
    return title ? [{ sourceUrl: canonicalCollectionUrl("hiap", link.attr("href")!), title, sourceCategories: [] }] : [];
  });
  return { entries, nextPage: null };
}

export function parseTokasDirectory(html: string) {
  const $ = load(html);
  const box = $(".container-box").filter((_, element) => cleanText($(element).find(".h2-block h2").first().text()) === "Open Call").first();
  if (!box.length) throw new Error("TOKAS open call section unavailable or changed");
  if (box.find(".no-message").text().includes("Currently no open calls")) return { entries: [], nextPage: null };
  const links = box.find('a[href*="/archive/application/"]').not(".info-block a").filter((_, element) => /\/20\d{2}\/\d{8}-\d+\.html$/u.test($(element).attr("href") ?? ""));
  if (!links.length) throw new Error("TOKAS current call links unavailable or changed");
  return { entries: links.toArray().flatMap((element) => {
    const title = cleanText($(element).text());
    return title ? [{ sourceUrl: canonicalCollectionUrl("tokas", $(element).attr("href")!), title, sourceCategories: [] }] : [];
  }), nextPage: null };
}

export function parseKyotoDirectory(html: string) {
  const $ = load(html);
  const rows = $("main .infoList .listItem");
  if (!rows.length) throw new Error("Kyoto current call listing unavailable or changed");
  return { entries: rows.toArray().flatMap((element) => {
    const row = $(element);
    const title = cleanText(row.find(".listItem-main").text());
    if (!residency.test(title)) return [];
    const raw = cleanText(row.find("time").text());
    const dateParts = raw.match(/^(\d{4})年(\d{1,2})月(\d{1,2})日$/u);
    const date = dateParts ? sourceDateOnly(`${dateParts[1]}-${dateParts[2].padStart(2, "0")}-${dateParts[3].padStart(2, "0")}`) : null;
    return [{ sourceUrl: canonicalCollectionUrl("kyoto_art_center", row.find("a").attr("href")!), title,
      sourceCategories: ["Residencies"], ...(date && row.find(".postItem-tag_end").length ? { deadline: { rawText: raw, date, precision: "date_only" as const } } : {}), closed: row.find(".postItem-tag_end").length > 0 || closed.test(title) }];
  }), nextPage: null };
}

export function parseInstitutionArticle(source: "hiap" | "tokas" | "kyoto_art_center", html: string, entry: SourceEntry) {
  const $ = load(html);
  const selectors = { hiap: ["#content h1", "#content"], tokas: [".h1-block h1", ".container-box"], kyoto_art_center: [".singleHead-txt .sectionTitle", "main .entryContent"] };
  const [heading, content] = selectors[source];
  const title = cleanText($(heading).first().text());
  const body = $(content).first();
  if (!title || !body.length) throw new Error(`${source} call detail unavailable or changed`);
  body.find("script,style,iframe,form,svg,nav,footer").remove();
  const bodyText = cleanText(body.text());
  // Preserve a complete deadline phrase when available; unsupported formats
  // remain ambiguous until the editorial pass, never an invented timestamp.
  const explicit = source === "hiap"
    ? bodyText.match(/\bDEADLINE:\s*(\d{1,2}\s+[A-Za-z]+\s+20\d{2})(?:,\s*\d{1,2}:\d{2}\s*(?:AM|PM)\s*\(GMT\s*[+-]\d{1,2}\))?/iu)
    : null;
  const date = explicit ? sourceDateOnly(explicit[1]) : null;
  const deadline = explicit ? { rawText: explicit[0], date, precision: "ambiguous" as const } : entry.deadline ?? null;
  return sourceCandidate(entry, { title, kind: "open_call", bodyText: bodyText.slice(0, 20000),
    deadline, officialLinkCandidates: [entry.sourceUrl],
    reviewFlags: ["new_institution_requires_review", ...(!entry.closed && (closed.test(title) || source === "kyoto_art_center" && $(".singleHead .postItem-tag_end").length > 0) ? ["source_call_closed"] : [])] });
}

export function parseArtistcallsDirectory(): never {
  // The publicly readable shell advertises outbound links but the live list is
  // access restricted. Do not fabricate stable detail identities or bypass it.
  throw new Error("Artistcalls public detail identities have not been verified");
}
export function parseArtistcallsArticle(): never { throw new Error("Artistcalls detail access unverified"); }
