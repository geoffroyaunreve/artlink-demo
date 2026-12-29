"use server";

import type { Locale } from "@/i18n/config";
import { buildOpportunityFacets } from "./filters";
import { listPublishedOpportunities } from "./service";

export async function getPreferenceFacets(locale: Locale) {
  const items = await listPublishedOpportunities(locale === "en" ? "en" : "zh");
  const currencies = new Set(["USD", "EUR", "CNY"]);
  for (const { applicationFee } of items) {
    if (applicationFee.currency) currencies.add(applicationFee.currency);
  }
  return { ...buildOpportunityFacets(items), currencies: [...currencies].sort() };
}
