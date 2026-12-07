import Link from "next/link";
import { ArrowRight, BedDouble, CalendarDays, Globe2, MapPin, WalletCards } from "lucide-react";
import { ResidencyArtwork } from "@/components/ResidencyArtwork";
import { OpportunityVerification } from "@/components/OpportunityVerification";
import type { Locale } from "@/i18n/config";
import { localizeHref } from "@/i18n/config";
import { getOpportunityUiCopy } from "@/i18n/opportunities";
import type { OpportunityListItem } from "@/modules/opportunities/types";
import { cn } from "@/lib/utils";

type OpportunityCardProps = {
  opportunity: OpportunityListItem;
  compact?: boolean;
  appearance?: "surface" | "editorial";
  className?: string;
  locale?: Locale;
};

export function OpportunityCard({
  opportunity,
  compact = false,
  appearance = "surface",
  className,
  locale = "zh",
}: OpportunityCardProps) {
  const copy = getOpportunityUiCopy(locale);
  const editorial = appearance === "editorial";
  const detailHref = localizeHref(`/opportunities/${opportunity.slug}`, locale);
  const showStatus = opportunity.status !== "open";

  return (
    <article
      className={cn(
        "min-w-0",
        editorial
          ? "border-t border-black/25"
          : "border border-zinc-200 transition hover:-translate-y-0.5 hover:border-zinc-300",
        compact ? "flex h-full flex-col" : "",
        className,
      )}
    >
      <div className="flex h-6 items-end">
        {showStatus ? (
          <span
            className={cn(
              "inline-flex h-6 min-w-32 items-center px-2.5 text-[11px] font-bold text-white",
              opportunity.status === "closing" ? "bg-[#D43B3B]" : "bg-[#365563]",
            )}
          >
            {opportunity.statusLabel}
          </span>
        ) : null}
      </div>

      <div className={cn("relative bg-zinc-100", compact ? "h-48" : "h-56", editorial ? "overflow-hidden" : "")}>
        <Link href={detailHref} className="relative block h-full" aria-label={`${copy.details}: ${opportunity.title}`}>
          <ResidencyArtwork
            slug={opportunity.slug}
            categoryCode={opportunity.category.code}
            categoryLabel={opportunity.category.label}
          />
        </Link>
      </div>

      <div className={cn("flex flex-1 flex-col bg-white", compact ? "p-4" : "p-5")}>
        <Link href={detailHref} className="line-clamp-2 text-base font-semibold leading-6 text-zinc-950 hover:underline">
          {opportunity.title}
        </Link>
        <p className="mt-2 truncate text-sm text-zinc-600">{opportunity.organizationName}</p>
        <OpportunityVerification opportunity={opportunity} locale={locale} />

        <p className="mt-3 flex items-start gap-1.5 text-xs leading-5 text-zinc-500">
          <MapPin className="mt-0.5 size-3.5 shrink-0" />
          {opportunity.location}
        </p>

        <div className="mt-4 grid border-y border-black/15 text-xs text-zinc-600 sm:grid-cols-2">
          <p className="flex items-center gap-2 border-b border-black/10 px-2 py-2 sm:border-r">
            <CalendarDays className="size-3.5 shrink-0" />
            <span className="line-clamp-2">{opportunity.deadlineDisplay}</span>
          </p>
          <p className="flex items-center gap-2 border-b border-black/10 px-2 py-2">
            <WalletCards className="size-3.5 shrink-0" />
            {opportunity.funding.label}
          </p>
          <p className="flex items-center gap-2 border-b border-black/10 px-2 py-2 sm:border-b-0 sm:border-r">
            <BedDouble className="size-3.5 shrink-0" />
            {opportunity.accommodation.label}
          </p>
          <p className="flex items-center gap-2 px-2 py-2">
            <Globe2 className="size-3.5 shrink-0" />
            {opportunity.applicationLanguages.map((language) => language.label).join(" / ")
              || (opportunity.verificationStatus === "source_listed" ? copy.notVerified : copy.notStated)}
          </p>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          <span className="bg-[var(--color-mist)] px-2.5 py-1 text-xs font-semibold text-[var(--color-ink)]">
            {opportunity.applicationFee.label}
          </span>
          {opportunity.acceptsInternational === true ? (
            <span className="bg-[var(--color-sage)] px-2.5 py-1 text-xs font-semibold text-[var(--color-ink)]">
              {copy.international}
            </span>
          ) : null}
          {opportunity.deadlineUncertaintyNote ? (
            <span className="bg-[var(--color-clay)] px-2.5 py-1 text-xs font-semibold text-[var(--color-ink)]">
              {copy.deadlineTimeNotStated}
            </span>
          ) : null}
        </div>

        {!compact ? <p className="mt-5 text-sm leading-7 text-zinc-600">{opportunity.summary}</p> : null}

        <Link href={detailHref} className="text-arrow-action mt-auto pt-5 text-zinc-950">
          {copy.details}
          <ArrowRight className="size-4" />
        </Link>
      </div>
    </article>
  );
}
