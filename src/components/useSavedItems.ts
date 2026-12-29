"use client";

import { useEffect, useState } from "react";
import { lookupOpportunities } from "@/app/profile/opportunities";
import type { Locale } from "@/i18n/config";
import { useAccount } from "./AccountProvider";

export type SavedItem = Awaited<ReturnType<typeof lookupOpportunities>>[number];

export function useSavedItems(locale: Locale) {
  const { savedDetails } = useAccount();
  const [result, setResult] = useState<{ items: SavedItem[] | null }>();

  useEffect(() => {
    if (!savedDetails?.length) return;
    let cancelled = false;
    const slugs = savedDetails.map(entry => entry.opportunity_slug);
    async function load() {
      const items: SavedItem[] = [];
      for (let i = 0; i < slugs.length; i += 30) {
        items.push(...await lookupOpportunities(slugs.slice(i, i + 30), locale));
        if (cancelled) return;
      }
      setResult({ items });
    }
    load().catch(() => { if (!cancelled) setResult({ items: null }); });
    return () => { cancelled = true; };
  }, [savedDetails, locale]);

  return { items: savedDetails?.length === 0 ? [] : result?.items };
}
