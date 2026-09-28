"use client";

import { getOpportunityUiCopy } from "@/i18n/opportunities";

export default function EnglishOpportunitiesError({ reset }: { reset: () => void }) {
  const copy = getOpportunityUiCopy("en");
  return (
    <main className="editorial-band-inner">
      <h1 className="text-4xl font-bold">{copy.errorTitle}</h1>
      <p className="mt-4 text-sm leading-7 text-zinc-700">{copy.errorDescription}</p>
      <button type="button" onClick={reset} className="mt-6 bg-zinc-950 px-4 py-2 text-sm font-semibold text-white">
        {copy.tryAgain}
      </button>
    </main>
  );
}
