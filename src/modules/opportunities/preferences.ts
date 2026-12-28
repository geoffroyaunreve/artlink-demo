import { z } from "zod";
import { getBrowserSupabase } from "@/lib/supabase/browser";
import { defaultOpportunityFilters } from "./filters";
import { categoryCodes, fundingTypes, regionCodes } from "./types";

// Only these persistent filters may be copied into the public catalogue.
export const preferenceSchema = z.object({
  category: z.enum([...categoryCodes, "all", "unclassified"]),
  discipline: z.string().max(64).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/u),
  region: z.enum([...regionCodes, "all", "unknown"]),
  country: z.string().regex(/^(?:[A-Z]{2}|all)$/u),
  funding: z.enum([...fundingTypes, "all", "mixed", "scholarship_available"]),
  noApplicationFee: z.boolean(),
  applicationFeeLimit: z.object({
    amount: z.number().min(0).max(99999999.99).multipleOf(0.01),
    currency: z.string().regex(/^[A-Z]{3}$/u),
  }).nullable(),
  accommodationProvided: z.boolean(),
  stipendProvided: z.boolean(),
}).refine(value => !(value.noApplicationFee && value.applicationFeeLimit));

export type Preferences = z.infer<typeof preferenceSchema>;
export const emptyPreferences = preferenceSchema.parse(defaultOpportunityFilters);

export function hasPreferences(filters: Preferences) {
  return (Object.keys(emptyPreferences) as (keyof Preferences)[]).some(key => filters[key] !== emptyPreferences[key]);
}

export async function readPreferences(userId: string, signal: AbortSignal) {
  const { data, error } = await getBrowserSupabase().from("residency_preferences")
    .select("filters").eq("user_id", userId).abortSignal(signal).maybeSingle();
  if (error) throw error;
  return data ? preferenceSchema.parse(data.filters) : emptyPreferences;
}

export async function writePreferences(userId: string, filters: Preferences) {
  const { error } = await getBrowserSupabase().from("residency_preferences")
    .upsert({ user_id: userId, filters: preferenceSchema.parse(filters) });
  if (error) throw error;
}
