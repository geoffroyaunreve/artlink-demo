import { z } from "zod";
import { categoryCodes } from "@/modules/opportunities/types";

export const collectionSourceSchema = z.enum([
  "on_the_move_rss", "on_the_move_directory", "artist_communities", "transartists", "nyfa",
  "artist_communities_ongoing", "res_artis", "artconnect", "artrabbit", "artquest", "air_j", "china_residencies",
  "creative_west", "residency_unlimited",
  "e_flux", "culture360",
  "banff_centre", "hiap", "tokas", "kyoto_art_center", "artistcalls",
]);
export type CollectionSource = z.infer<typeof collectionSourceSchema>;

const suggestionSchema = z.object({
  code: z.string().min(1),
  evidence: z.string().min(1),
  method: z.enum(["source_field", "title_rule", "body_rule"]),
});

export const sourceDetailSectionSchema = z.object({
  kind: z.enum(["overview", "duration", "cost", "support", "requirements", "eligibility"]),
  label: z.string().max(160),
  text: z.string().trim().min(1).max(20000),
  sourceUrl: z.url(),
});
export type SourceDetailSection = z.infer<typeof sourceDetailSectionSchema>;

// An unverified collection item is deliberately NOT a catalog import draft.
// Missing translations or facts must never be invented to satisfy that schema.
export const collectionItemSchema = z.object({
  schemaVersion: z.literal(1),
  sourceUrl: z.url(),
  discoveryUrl: z.url().optional(),
  title: z.string().min(1).max(1000),
  hostName: z.string().min(1).optional(),
  programName: z.string().min(1).optional(),
  kind: z.enum(["open_call", "program_profile"]).optional(),
  sourceLocationLabels: z.array(z.string()).optional(),
  applicationStartDate: z.iso.date().optional(),
  sourceCategories: z.array(z.string()),
  sourceDisciplines: z.array(z.string()),
  destinationCountries: z.array(z.string()),
  applicantTypes: z.array(z.string()),
  mobility: z.array(z.string()),
  bodyText: z.string().max(20000),
  details: z.array(sourceDetailSectionSchema).max(40).optional(),
  officialLinkCandidates: z.array(z.url()),
  deadline: z.object({
    rawText: z.string().min(1),
    date: z.iso.date().nullable(),
    precision: z.enum(["date_only", "ambiguous", "not_applicable", "exact_timestamp"]),
    at: z.iso.datetime({ offset: true }).optional(),
    timezone: z.string().optional(),
  }).refine((deadline) => deadline.precision === "exact_timestamp"
    ? Boolean(deadline.at && deadline.timezone) : !deadline.at && !deadline.timezone,
  "Exact deadlines require a timestamp and timezone; date-only deadlines cannot assert one").nullable(),
  suggestions: z.object({
    disciplines: z.array(suggestionSchema),
    categories: z.array(suggestionSchema.extend({ code: z.enum(categoryCodes), strength: z.enum(["purpose", "activity"]).optional() })),
  }),
  // A mention of money, accommodation or international work is not proof.
  fundingType: z.literal("unknown"),
  applicationFeeStatus: z.literal("unknown"),
  accommodationStatus: z.literal("unknown"),
  acceptsInternational: z.null(),
  reviewFlags: z.array(z.string()),
});

export type CollectionItem = z.infer<typeof collectionItemSchema>;
export type SourceEntry = {
  sourceUrl: string;
  title: string;
  sourceCategories: string[];
  destinationCountries?: string[];
  deadline?: CollectionItem["deadline"];
  discoveryUrl?: string;
  officialLinkCandidates?: string[];
  closed?: boolean;
};

export function canonicalSourceUrl(value: string) {
  const url = new URL(value, "https://on-the-move.org");
  if (url.origin !== "https://on-the-move.org" || !/^\/news\/[a-z0-9-]+\/?$/u.test(url.pathname)) {
    throw new Error("Expected an On the Move news URL");
  }
  return `${url.origin}${url.pathname.replace(/\/$/u, "")}`;
}

export function sourceDateOnly(rawText: string): string | null {
  const months = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
  const raw = rawText.trim();
  if (z.iso.date().safeParse(raw).success) return raw;
  const us = raw.match(/^([A-Za-z]+)\.?\s+(\d{1,2}),\s+(\d{4})$/u);
  const match = us ? [us[0], us[2], us[1], us[3]] : raw.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/u);
  if (!match) return null;
  const month = months.findIndex((name) => name === match[2].toLowerCase() || name.slice(0, 3) === match[2].toLowerCase());
  if (month === -1) return null;
  const date = `${match[3]}-${String(month + 1).padStart(2, "0")}-${match[1].padStart(2, "0")}`;
  return z.iso.date().safeParse(date).success ? date : null;
}
