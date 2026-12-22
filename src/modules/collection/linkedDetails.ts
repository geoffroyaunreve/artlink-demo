import { load } from "cheerio";
import { officialCallsFor, parseOfficialCall, parseOfficialLines } from "@/modules/collection/officialDetails";
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import type { CollectionItem, SourceDetailSection } from "@/modules/collection/schemas";

export function parsePublicApplication(html: string, sourceUrl: string) {
  const $ = load(html);
  $("script,style,iframe,nav,footer").remove();
  const details: SourceDetailSection[] = [];
  $("h2,h3").each((_, element) => {
    const heading = $(element).text().replace(/\s+/gu, " ").trim();
    let kind: SourceDetailSection["kind"] | undefined;
    if (/\b(?:portfolio|curriculum vitae|short biography|project proposal|motivation letter|upload)\b/iu.test(heading)) kind = "requirements";
    else if (/\b(?:residency|programme?|stay)\b/iu.test(heading) && /\d|duration|dates|period/iu.test(heading)) kind = "duration";
    else if (/\b(?:eligibility|qualifications?|who can apply)\b/iu.test(heading)) kind = "eligibility";
    if (!kind) return;
    const following = $(element).nextUntil("h2,h3").text().replace(/\s+/gu, " ").trim();
    const text = [heading, following].filter(Boolean).join(" ");
    details.push({ kind, label: "Application form", text: text.length > 20000 ? text.slice(0, 19999) + "…" : text, sourceUrl });
  });
  const text = $("body").text();
  return { details, closed: /\b(?:this form is (?:now )?closed|no longer accepting submissions)\b/iu.test(text) };
}

async function readPublicDocument(url: string, format: "html" | "pdf") {
  const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(15000),
    headers: { "User-Agent": "ResidencyLabCatalog/1.0", Accept: format === "pdf" ? "application/pdf" : "text/html" } });
  if (response.status !== 200 || !response.headers.get("content-type")?.includes(format === "pdf" ? "application/pdf" : "text/html")) throw new Error("Public page unavailable");
  const reader = response.body?.getReader();
  if (!reader) throw new Error("Public page has no body");
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > (format === "pdf" ? 8_000_000 : 2_000_000)) { await reader.cancel(); throw new Error("Public page too large"); }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}

async function readPublicHtml(url: string) {
  return (await readPublicDocument(url, "html")).toString("utf8");
}

async function readPublicPdf(url: string) {
  const data = await readPublicDocument(url, "pdf");
  if (data.subarray(0, 5).toString() !== "%PDF-") throw new Error("Invalid PDF header");
  const bundled = join(homedir(), ".cache/codex-runtimes/codex-primary-runtime/dependencies/native/poppler/poppler/bin/pdftotext");
  const executable = process.env.RESIDENCY_PDFTOTEXT || (existsSync(bundled) ? bundled : "pdftotext");
  return new Promise<string[]>((resolve, reject) => {
    const child = execFile(executable, ["-raw", "-f", "1", "-l", "25", "-", "-"], {
      timeout: 15000, maxBuffer: 1_000_000, encoding: "utf8",
    }, (error, stdout) => {
      if (error) { reject(error); return; }
      resolve(stdout.replace(/\u200b/gu, "").split(/\r?\n|\f/u).map(line => line.trim().replace(/\s+/gu, " ")).filter(Boolean));
    });
    child.stdin!.on("error", reject);
    child.stdin!.end(data);
  });
}

export async function enrichLinkedApplication(item: CollectionItem, read: (url: string) => Promise<string> = readPublicHtml,
  readPdf: (url: string) => Promise<string[]> = read === readPublicHtml ? readPublicPdf : async () => []) {
  // Only inspected application pages and an explicitly supported public form
  // provider. Each requested URL is an exact allow-listed HTTPS address.
  const calls = officialCallsFor(item);
  const form = item.officialLinkCandidates.find((value) => /^https:\/\/tally\.so\/r\/[A-Za-z0-9]+$/u.test(value));
  if (!calls.length && !form) return item;
  let details = [...(item.details ?? [])];
  const flags = new Set(item.reviewFlags.filter((flag) => flag !== "linked_details_unavailable" && flag !== "linked_deadline_conflict"));
  let matchedCalls = 0;
  const parentPages = new Map<string, string>();
  for (const call of calls) {
    try {
      if (call.linkedFrom) {
        const parent = parentPages.get(call.linkedFrom) ?? await read(call.linkedFrom);
        parentPages.set(call.linkedFrom, parent);
        const $ = load(parent);
        const links = $("a[href]").toArray().map(element => {
          try { return new URL($(element).attr("href")!, call.linkedFrom).href; } catch { return ""; }
        });
        if (!links.includes(call.url) && !$.text().includes(call.url) && !$.text().includes(call.url.replace(/^https:\/\/(?:www\.)?/u, ""))) {
          throw new Error("Supplementary document no longer linked");
        }
      }
      const parsed = call.format === "pdf"
        ? parseOfficialLines(await readPdf(call.url), call, item.deadline!.date!)
        : parseOfficialCall(await read(call.url), call, item.deadline!.date!);
      if (parsed.status === "matched") {
        matchedCalls += 1;
        details = [...details.filter((section) => section.sourceUrl !== call.url), ...parsed.details];
      } else {
        if (parsed.status === "deadline_mismatch") flags.add("linked_deadline_conflict");
        else if (!call.optional) flags.add("linked_details_unavailable");
      }
    } catch {
      if (!call.optional) flags.add("linked_details_unavailable");
    }
  }
  if (calls.length && !matchedCalls) flags.add("linked_details_unavailable");
  if (form) {
    try {
      const parsed = parsePublicApplication(await read(form), form);
      if (parsed.details.length) details = [...details.filter((section) => section.sourceUrl !== form), ...parsed.details];
      else if (!parsed.closed) flags.add("linked_details_unavailable");
      if (parsed.closed) flags.add("source_call_closed");
    } catch {
      flags.add("linked_details_unavailable");
    }
  }
  if (flags.has("linked_deadline_conflict")) details = [...(item.details ?? [])];
  // Retain the linked facts within the existing observation limit. Base
  // source sections can be regenerated from the unmodified body text.
  const linked = details.filter((section) => section.sourceUrl !== item.sourceUrl);
  const original = details.filter((section) => section.sourceUrl === item.sourceUrl);
  return { ...item, details: [...linked, ...original].slice(0, 40), reviewFlags: [...flags] };
}
