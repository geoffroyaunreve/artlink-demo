import Link from "@/components/NavigationLink";
import { ArrowRight, Banknote, BedDouble, CalendarDays, Languages, MapPin } from "lucide-react";
import { FavoriteButton } from "@/components/FavoriteButton";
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
  responsiveCatalog?: boolean;
  appearance?: "surface" | "editorial";
  className?: string;
  locale?: Locale;
};

export function OpportunityCard({
  opportunity,
  compact = false,
  responsiveCatalog = false,
  appearance = "surface",
  className,
  locale = "zh",
}: OpportunityCardProps) {
  const copy = getOpportunityUiCopy(locale);
  const editorial = appearance === "editorial";
  const detailHref = localizeHref(`/opportunities/${opportunity.slug}`, locale);
  const showStatus = opportunity.status !== "open";
  const fee = opportunity.applicationFee;
  const feeText = fee.code === "unknown" ? copy.factNotStated : fee.code === "paid" && fee.amount !== null && fee.currency
    ? `${fee.amount.toLocaleString(locale === "en" ? "en" : "zh-CN")} ${fee.currency}` : fee.code === "free" ? copy.feeFree : copy.feeCharged;
  const freeApplication = fee.code === "free";
  const languageLabel = opportunity.applicationLanguages.length ? copy.applicationLanguages : opportunity.requiredSpokenLanguages?.length ? copy.requiredSpokenLanguages : copy.programmeLanguages;
  const languageShort = opportunity.applicationLanguages.length ? copy.applicationLanguageShort : opportunity.requiredSpokenLanguages?.length ? copy.requiredLanguageShort : copy.programmeLanguageShort;
  const languages = (opportunity.applicationLanguages.length ? opportunity.applicationLanguages : opportunity.requiredSpokenLanguages?.length ? opportunity.requiredSpokenLanguages : opportunity.programmeLanguages ?? [])
    .map((language) => language.label).join(" / ");

  return (
    <article
      className={cn(
        "min-w-0",
        editorial
          ? "border-t border-black/25"
          : "border border-zinc-200 transition hover:-translate-y-0.5 hover:border-zinc-300",
        compact ? "flex flex-col" : "",
        compact && !responsiveCatalog ? "h-full" : "",
        className,
      )}
    >
      {(showStatus || !responsiveCatalog) && <div className={cn("flex h-6 items-end", responsiveCatalog && "max-sm:h-5")}>
        {showStatus ? (
          <span
            className={cn(
              "inline-flex h-6 min-w-32 items-center px-2.5 text-[11px] font-bold text-white",
              responsiveCatalog && "max-sm:h-5 max-sm:min-w-0 max-sm:max-w-full max-sm:px-1.5 max-sm:text-[10px]",
              opportunity.status === "closing" ? "bg-[#D43B3B]" : "bg-[#365563]",
            )}
          >
            {opportunity.statusLabel}
          </span>
        ) : null}
      </div>}

      <div className={cn("relative shrink-0 bg-zinc-100", compact ? "h-48" : "h-56", editorial ? "overflow-hidden" : "", responsiveCatalog && "max-sm:aspect-square max-sm:h-auto")}>
        <Link href={detailHref} className="relative block h-full" aria-label={`${copy.details}: ${opportunity.title}`}>
          <ResidencyArtwork
            slug={opportunity.slug}
            categoryCode={opportunity.category.code}
            categoryLabel={opportunity.category.label}
            className={responsiveCatalog ? "max-sm:[&>p]:bottom-1.5 max-sm:[&>p]:right-1.5 max-sm:[&>p]:max-w-[90%] max-sm:[&>p]:text-right max-sm:[&>p]:text-[11px] max-sm:[&>p]:leading-tight" : undefined}
          />
        </Link>
        <FavoriteButton slug={opportunity.slug} title={opportunity.title} locale={locale} className="absolute! top-2 right-2 z-10" />
      </div>

      <div className={cn("flex flex-1 flex-col bg-white", compact ? "p-4" : "p-5", responsiveCatalog && "max-sm:p-2")}>
        <Link href={detailHref} className={cn("text-base font-semibold leading-6 text-zinc-950 hover:underline", responsiveCatalog ? "sm:line-clamp-2 max-sm:line-clamp-3 max-sm:break-words max-sm:text-[13px] max-sm:leading-[1.32]" : "line-clamp-2")} title={responsiveCatalog ? opportunity.title : undefined}>
          {opportunity.title}
        </Link>
        <p className={cn("mt-2 truncate text-sm text-zinc-600", responsiveCatalog && "max-sm:hidden")}>{opportunity.organizationName}</p>
        <OpportunityVerification opportunity={opportunity} locale={locale} showDate={false} compactOnMobile={responsiveCatalog} />

        <p className={cn("mt-3 flex items-start gap-1.5 text-xs leading-5 text-zinc-500", responsiveCatalog && "max-sm:mt-1.5 max-sm:gap-1 max-sm:text-[11px] max-sm:leading-[15px] max-sm:text-zinc-700 max-sm:[&>svg]:size-3")} title={responsiveCatalog ? opportunity.location : undefined}>
          <MapPin className="mt-0.5 size-3.5 shrink-0" />
          <span className={responsiveCatalog ? "min-w-0 max-sm:line-clamp-2 max-sm:break-words" : undefined}>{opportunity.location}</span>
        </p>

        <div className={cn("mt-4 grid border-y border-black/15 text-xs text-zinc-600 sm:grid-cols-2", responsiveCatalog && "max-sm:mt-1 max-sm:border-y-0 max-sm:text-[11px] max-sm:leading-[15px]")}>
          <p title={opportunity.verificationStatus === "source_listed" ? copy.sourceDeadline : copy.deadline} className={cn("flex min-w-0 items-center gap-2 border-b border-black/10 px-2 py-2 sm:border-r", responsiveCatalog && "max-sm:gap-1 max-sm:border-b-0 max-sm:px-0 max-sm:py-0.5 max-sm:[&>svg]:size-3")}>
            <CalendarDays className="size-3.5 shrink-0" aria-hidden="true" />
            <span className={cn("min-w-0 break-words", responsiveCatalog ? "hidden sm:line-clamp-2" : "line-clamp-2")}>{opportunity.deadlineDisplay}</span>
            {responsiveCatalog ? <span className="min-w-0 break-words sm:hidden" title={opportunity.deadlineRawText}>{opportunity.deadlineCompactDisplay}</span> : null}
          </p>
          <p title={copy.applicationFee} className={cn("flex min-w-0 items-center gap-2 border-b border-black/10 px-2 py-2", responsiveCatalog && "max-sm:gap-1 max-sm:border-b-0 max-sm:px-0 max-sm:py-0.5 max-sm:[&>svg]:size-3")}>
            <Banknote className="size-3.5 shrink-0" aria-hidden="true" />
            <span data-application-fee={fee.code} className="min-w-0 [overflow-wrap:anywhere]">{feeText}</span>
          </p>
          <p title={copy.accommodation} className={cn("flex items-center gap-2 border-b border-black/10 px-2 py-2 sm:border-b-0 sm:border-r", responsiveCatalog && "max-sm:hidden")}>
            <BedDouble className="size-3.5 shrink-0" aria-hidden="true" />
            {opportunity.accommodation.code === "unknown" ? copy.factNotStated : opportunity.accommodation.label}
          </p>
          <p title={languageLabel} className={cn("flex min-w-0 items-center gap-2 px-2 py-2", responsiveCatalog && "max-sm:hidden")}>
            <Languages className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="min-w-0 [overflow-wrap:anywhere]" title={languages ? `${languageLabel}: ${languages}` : undefined}>
              {languages ? `${languageShort} · ${languages}` : copy.factNotStated}
            </span>
          </p>
        </div>

        {(freeApplication || opportunity.acceptsInternational || opportunity.focusedDiscipline) && <div className={cn("mt-4 flex flex-wrap gap-1.5", responsiveCatalog && (freeApplication || opportunity.focusedDiscipline ? "max-sm:mt-2" : "max-sm:hidden"))}>
          {freeApplication ? <span data-free-application-badge className={cn("bg-[var(--color-mist)] px-2.5 py-1 text-xs font-semibold text-[var(--color-ink)]", responsiveCatalog && "max-sm:px-1.5 max-sm:py-0.5 max-sm:text-[11px]")}>
            {fee.label}
          </span> : null}
          {opportunity.acceptsInternational === true ? (
            <span className={cn("bg-[var(--color-sage)] px-2.5 py-1 text-xs font-semibold text-[var(--color-ink)]", responsiveCatalog && "max-sm:hidden")}>
              {copy.international}
            </span>
          ) : null}
          {opportunity.focusedDiscipline ? (
            <span data-focused-discipline={opportunity.focusedDiscipline.code} className={cn("bg-[var(--color-lilac)] px-2.5 py-1 text-xs font-semibold text-[var(--color-ink)]", responsiveCatalog && "max-sm:px-1.5 max-sm:py-0.5 max-sm:text-[11px]")}>
              {opportunity.focusedDiscipline.label}
            </span>
          ) : null}
        </div>}

        {!compact ? <p className="mt-5 text-sm leading-7 text-zinc-600">{opportunity.summary}</p> : null}

        <Link href={detailHref} aria-label={responsiveCatalog ? `${copy.details}: ${opportunity.title}` : undefined} className={cn("text-arrow-action mt-auto pt-5 text-zinc-950", responsiveCatalog && "relative top-2 max-sm:top-1 max-sm:min-h-11 max-sm:min-w-11 max-sm:max-w-full max-sm:gap-2!")}>
          <span className={responsiveCatalog ? "max-sm:text-xs" : undefined}>{copy.details}</span>
          <ArrowRight className="size-4" />
        </Link>
      </div>
    </article>
  );
}
