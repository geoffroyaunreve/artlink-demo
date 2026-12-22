import { CircleCheck, Link2 } from "lucide-react";
import { InfoDisclosure } from "@/components/InfoDisclosure";
import type { Locale } from "@/i18n/config";
import { getOpportunityUiCopy } from "@/i18n/opportunities";
import type { OpportunityListItem } from "@/modules/opportunities/types";

export function OpportunityVerification({ opportunity, locale, showDate = true, compactOnMobile = false, showExplanation = false }: {
  opportunity: Pick<OpportunityListItem, "verificationStatus" | "sourceName" | "sourceUrl" | "sourceCheckedAt" | "sourceCollectedAt">;
  locale: Locale;
  showDate?: boolean;
  compactOnMobile?: boolean;
  showExplanation?: boolean;
}) {
  // Legacy prototype cards have no public catalog verification tier.
  if (!opportunity.verificationStatus) return null;
  const copy = getOpportunityUiCopy(locale);
  const verified = opportunity.verificationStatus === "verified";
  const Icon = verified ? CircleCheck : Link2;
  const date = verified ? opportunity.sourceCheckedAt : opportunity.sourceCollectedAt?.slice(0, 10);
  const dateNote = showDate && date ? `${verified ? copy.latestCheck : copy.collectedAt}: ${date}` : null;
  const explanation = showExplanation
    ? [verified ? null : copy.sourceListingNote, dateNote].filter(Boolean).join("\n\n")
    : "";
  const tierLabel = (
    <p className={`flex items-center gap-1.5 font-semibold break-words${compactOnMobile ? " max-sm:gap-1 max-sm:font-medium max-sm:[&>svg]:size-3" : ""}`}>
      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
      {verified ? copy.officiallyVerified : copy.sourceListed}
    </p>
  );
  return (
    <div className={`mt-4 border-t border-black/15 pt-3 text-xs leading-5 text-zinc-700${compactOnMobile ? " max-sm:mt-1.5 max-sm:border-t-0 max-sm:pt-0 max-sm:text-[11px] max-sm:leading-[15px]" : ""}`}>
      {explanation ? (
        <InfoDisclosure description={explanation} label={verified ? copy.verifiedExplanation : copy.sourceExplanation}>{tierLabel}</InfoDisclosure>
      ) : tierLabel}
      <a href={opportunity.sourceUrl} target="_blank" rel="noreferrer" className={`mt-1 inline-block underline underline-offset-4 hover:text-zinc-950${compactOnMobile ? " max-sm:hidden" : ""}`}>
        {opportunity.sourceName}
      </a>
      {!showExplanation && dateNote ? <p>{dateNote}</p> : null}
    </div>
  );
}
