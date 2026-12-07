import { CircleCheck, Link2 } from "lucide-react";
import type { Locale } from "@/i18n/config";
import { getOpportunityUiCopy } from "@/i18n/opportunities";
import type { OpportunityListItem } from "@/modules/opportunities/types";

export function OpportunityVerification({ opportunity, locale }: {
  opportunity: Pick<OpportunityListItem, "verificationStatus" | "sourceName" | "sourceUrl" | "sourceCheckedAt" | "sourceCollectedAt">;
  locale: Locale;
}) {
  // Legacy prototype cards have no public catalog verification tier.
  if (!opportunity.verificationStatus) return null;
  const copy = getOpportunityUiCopy(locale);
  const verified = opportunity.verificationStatus === "verified";
  const Icon = verified ? CircleCheck : Link2;
  const date = verified ? opportunity.sourceCheckedAt : opportunity.sourceCollectedAt?.slice(0, 10);
  return (
    <div className="mt-4 border-t border-black/15 pt-3 text-xs leading-5 text-zinc-700">
      <p className="flex items-center gap-1.5 font-semibold">
        <Icon className="size-3.5 shrink-0" aria-hidden="true" />
        {verified ? copy.officiallyVerified : copy.sourceListed}
      </p>
      <a href={opportunity.sourceUrl} target="_blank" rel="noreferrer" className="mt-1 inline-block underline underline-offset-4 hover:text-zinc-950">
        {opportunity.sourceName}
      </a>
      {date ? <p>{verified ? copy.latestCheck : copy.collectedAt}: {date}</p> : null}
    </div>
  );
}
