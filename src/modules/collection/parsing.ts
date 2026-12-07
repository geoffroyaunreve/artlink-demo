import type { CheerioAPI } from "cheerio";
import { z } from "zod";
import { sourceDateOnly, type CollectionItem } from "@/modules/collection/schemas";

export function cleanText(value: string) { return value.replace(/\s+/gu, " ").trim(); }

export function dateEvidence(rawText: string): CollectionItem["deadline"] {
  return rawText ? { rawText, date: sourceDateOnly(rawText), precision: "date_only" } : null;
}

export function ukDateEvidence(rawText: string): CollectionItem["deadline"] {
  const match = rawText.match(/^(\d{2})\/(\d{2})\/(\d{4})$/u);
  const date = match ? `${match[3]}-${match[2]}-${match[1]}` : null;
  return rawText ? { rawText, date: date && z.iso.date().safeParse(date).success ? date : null, precision: "date_only" } : null;
}

export function externalLinks($: CheerioAPI, selector: string, sourceUrl: string) {
  const source = new URL(sourceUrl);
  return [...new Set($(selector).toArray().flatMap((element) => {
    try {
      const url = new URL($(element).attr("href") ?? "", source);
      if (!["https:", "http:"].includes(url.protocol) || url.origin === source.origin || url.username || url.password
        || /\.(?:jpe?g|png|gif|webp|svg|pdf)$/iu.test(url.pathname)
        || /(?:^|\.)(?:facebook|instagram|twitter|linkedin|google)\.com$/u.test(url.hostname)) return [];
      // Retain an HTTP source link as evidence; never silently upgrade to HTTPS.
      return [url.href];
    } catch { return []; }
  }))];
}

export function tableValue($: CheerioAPI, label: string) {
  return $("th").filter((_, element) => cleanText($(element).text()) === label).first().next("td");
}
