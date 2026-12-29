"use server";

import { z } from "zod";
import type { Locale } from "@/i18n/config";
import { buildChecklist } from "@/modules/applications/requirements";
import { mapOpportunityListItem } from "@/modules/opportunities/mapper";
import { findPublishedOpportunityRows } from "@/modules/opportunities/repository";

export async function applicationDetails(slugs: string[], locale: Locale) {
  const requested = z.array(z.string().max(250).regex(/^[a-z0-9-]+$/)).min(1).max(30).parse(slugs);
  const now = new Date();
  const rows = await findPublishedOpportunityRows(requested);
  return rows.filter(row => !row.application_open_at || new Date(row.application_open_at) <= now)
    .map(row => {
      const { slug, title, location, status, deadlineDisplay, applicationUrl, funding } =
        mapOpportunityListItem(row, locale === "en" ? "en" : "zh", now);
      return { slug, title, location, status, deadlineDisplay, applicationUrl, funding: funding.label, groups: buildChecklist(row) };
    });
}
