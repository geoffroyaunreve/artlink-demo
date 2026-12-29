"use server";

import { z } from "zod";
import type { Locale } from "@/i18n/config";
import { mapOpportunityListItem } from "@/modules/opportunities/mapper";
import { findPublishedOpportunityRows } from "@/modules/opportunities/repository";

// Only look up public catalog data. Keep closed calls so their deadlines remain visible.
export async function lookupOpportunities(slugs: string[], locale: Locale) {
  const requested = z.array(z.string().regex(/^[a-z0-9-]+$/).max(250)).min(1).max(30).parse(slugs);
  const now = new Date();
  const rows = await findPublishedOpportunityRows(requested);
  return rows.filter(row => !row.application_open_at || new Date(row.application_open_at) <= now)
    .map(row => {
      const { slug, title, location, category, status, statusLabel, deadlineDisplay, deadlinePrecision, conservativeCloseAt } =
        mapOpportunityListItem(row, locale === "en" ? "en" : "zh", now);
      return { slug, title, location, category, status, statusLabel, deadlineDisplay, deadlinePrecision, conservativeCloseAt, deadlineDate: row.deadline_date };
    });
}
