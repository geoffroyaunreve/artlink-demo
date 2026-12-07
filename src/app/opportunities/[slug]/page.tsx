import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  BedDouble,
  Building2,
  CalendarDays,
  Globe2,
  MapPin,
  Plane,
  ShieldCheck,
  WalletCards,
} from "lucide-react";
import { ResidencyArtwork } from "@/components/ResidencyArtwork";
import { StatusBadge } from "@/components/StatusBadge";
import { OpportunityVerification } from "@/components/OpportunityVerification";
import type { Locale } from "@/i18n/config";
import { localizeHref } from "@/i18n/config";
import { getOpportunityUiCopy } from "@/i18n/opportunities";
import { getPublishedOpportunityBySlug } from "@/modules/opportunities/service";
import type { OpportunityDetail } from "@/modules/opportunities/types";

export const dynamic = "force-dynamic";

type OpportunityDetailPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({
  params,
}: OpportunityDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const opportunity = await getPublishedOpportunityBySlug(slug, "zh");

  return {
    title: opportunity
      ? `${opportunity.title} | Residency Lab 驻留实验室`
      : "驻留详情 | Residency Lab 驻留实验室",
    description: opportunity?.summary,
  };
}

export function OpportunityDetailPageView({
  opportunity,
  locale,
}: {
  opportunity: OpportunityDetail;
  locale: Locale;
}) {
  const copy = getOpportunityUiCopy(locale);
  const unknown = opportunity.verificationStatus === "source_listed" ? copy.notVerified : copy.notStated;
  const HostIcon = opportunity.verificationStatus === "verified" ? ShieldCheck : Building2;
  const yesNoUnknown = (value: boolean | null) => (
    value === null ? unknown : value ? copy.yes : copy.no
  );
  const formatFee = (fee: OpportunityDetail["applicationFee"]) => (
    fee.amount === null || !fee.currency
      ? fee.label
      : `${fee.label} · ${fee.currency} ${fee.amount.toLocaleString(locale === "en" ? "en" : "zh-CN")}`
  );
  const facts = [
    { label: copy.location, value: opportunity.location, icon: MapPin },
    { label: copy.duration, value: opportunity.duration, icon: CalendarDays },
    { label: copy.funding, value: opportunity.funding.label, icon: WalletCards },
    {
      label: copy.applicationLanguages,
      value: opportunity.applicationLanguages.map((item) => item.label).join(" / ") || unknown,
      icon: Globe2,
    },
  ];
  const supportFacts = [
    { label: copy.applicationFee, value: formatFee(opportunity.applicationFee), icon: WalletCards },
    { label: copy.programFee, value: formatFee(opportunity.programFee), icon: WalletCards },
    { label: copy.accommodation, value: opportunity.accommodation.label, icon: BedDouble },
    { label: copy.studio, value: opportunity.studio.label, icon: Building2 },
    { label: copy.stipend, value: opportunity.stipend.label, icon: WalletCards },
    { label: copy.travelSupport, value: opportunity.travelSupport.label, icon: Plane },
  ];

  return (
    <div>
      <section className="bg-[var(--color-paper)]">
        <div className="editorial-band-inner !pt-8 lg:!pt-12">
          <Link
            href={localizeHref("/opportunities", locale)}
            className="text-arrow-action text-zinc-950"
            data-direction="back"
          >
            <ArrowLeft className="size-4" />
            {copy.back}
          </Link>

          <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(380px,0.95fr)] lg:items-stretch">
            <div className="flex flex-col justify-center py-4 lg:py-10">
              <div className="flex flex-wrap gap-2">
                <StatusBadge
                  status={opportunity.status}
                  label={opportunity.statusLabel}
                  className="border-black/20 bg-transparent text-zinc-950"
                />
                <span className="rounded-md border border-black/20 px-2 py-1 text-xs font-semibold">
                  {opportunity.category.label}
                </span>
                <span className="rounded-md border border-black/20 px-2 py-1 text-xs font-semibold">
                  {opportunity.funding.label}
                </span>
              </div>
              <h1 className="mt-7 max-w-4xl text-5xl font-bold leading-[1.03] tracking-tight sm:text-6xl xl:text-7xl">
                {opportunity.title}
              </h1>
              <OpportunityVerification opportunity={opportunity} locale={locale} />
              {opportunity.verificationStatus === "source_listed" ? (
                <p className="mt-4 max-w-3xl text-sm leading-7 text-zinc-700">{copy.sourceListingNote}</p>
              ) : null}
              <p className="mt-6 max-w-3xl text-base leading-8 text-zinc-700">
                {opportunity.summary}
              </p>
              <a
                href={opportunity.applicationUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-8 inline-flex w-fit items-center gap-2 bg-zinc-950 px-5 py-3 text-sm font-semibold text-white"
              >
                {opportunity.verificationStatus === "source_listed" ? copy.sourceApplication : copy.apply}
                <ArrowUpRight className="size-4" />
              </a>
            </div>

            <div className="relative min-h-[360px] overflow-hidden lg:min-h-[560px]">
              <ResidencyArtwork
                slug={opportunity.slug}
                categoryCode={opportunity.category.code}
                categoryLabel={opportunity.category.label}
              />
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[var(--tone-paper-soft)]">
        <div className="editorial-band-inner">
          <div className="grid grid-cols-2 border-t border-black/25 lg:grid-cols-4">
            {facts.map((fact) => {
              const Icon = fact.icon;
              return (
                <div
                  key={fact.label}
                  className="border-b border-black/20 py-6 pr-4 odd:border-r lg:border-b-0 lg:border-r lg:px-6 lg:first:pl-0 lg:last:border-r-0"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs font-bold uppercase tracking-[0.12em] text-zinc-600">
                      {fact.label}
                    </p>
                    <Icon className="size-4 text-zinc-600" />
                  </div>
                  <p className="mt-4 text-base font-bold">{fact.value}</p>
                </div>
              );
            })}
          </div>

          <div className="mt-16 grid gap-12 lg:grid-cols-[1.2fr_0.8fr]">
            <article>
              <h2 className="text-4xl font-bold tracking-tight">{copy.overview}</h2>
              <p className="mt-6 whitespace-pre-line text-base leading-8 text-zinc-700">
                {opportunity.description}
              </p>
            </article>

            <aside className="border-t border-black/25 py-6">
              <h2 className="text-2xl font-bold">{opportunity.verificationStatus === "source_listed" ? copy.sourceDeadline : copy.deadline}</h2>
              <p className="mt-5 text-lg font-semibold">{opportunity.deadlineRawText}</p>
              {opportunity.deadlineUncertaintyNote ? (
                <p className="mt-3 text-sm leading-7 text-amber-900">
                  {opportunity.deadlineUncertaintyNote}
                </p>
              ) : null}
              {opportunity.deadlineNotes ? (
                <p className="mt-3 text-sm leading-7 text-zinc-700">{opportunity.deadlineNotes}</p>
              ) : null}
              <p className="mt-6 text-xs text-zinc-600">
                {opportunity.verificationStatus === "source_listed"
                  ? `${copy.collectedAt}: ${opportunity.sourceCollectedAt?.slice(0, 10) ?? copy.unknown}`
                  : `${copy.latestCheck}: ${opportunity.sourceCheckedAt}`}
              </p>
              <a
                href={opportunity.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="text-arrow-action mt-4 text-zinc-950"
              >
                {copy.source}
                <ArrowUpRight className="size-4" />
              </a>
            </aside>
          </div>
        </div>
      </section>

      <section className="bg-[var(--color-lilac)]">
        <div className="editorial-band-inner">
          <h2 className="text-5xl font-bold tracking-tight sm:text-6xl">{copy.costAndSupport}</h2>
          <div className="mt-12 grid gap-x-8 md:grid-cols-2 lg:grid-cols-3">
            {supportFacts.map((fact) => {
              const Icon = fact.icon;
              return (
                <div key={fact.label} className="border-t border-black/25 py-5">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold">{fact.label}</p>
                    <Icon className="size-4" />
                  </div>
                  <p className="mt-4 text-sm leading-7 text-zinc-700">{fact.value}</p>
                </div>
              );
            })}
          </div>
          <div className="mt-10 grid gap-10 lg:grid-cols-2">
            <div>
              <h3 className="text-2xl font-bold">{copy.costDetails}</h3>
              <p className="mt-4 whitespace-pre-line text-sm leading-7 text-zinc-700">{opportunity.costDetails}</p>
            </div>
            <div>
              <h3 className="text-2xl font-bold">{copy.programmeSupport}</h3>
              <p className="mt-4 whitespace-pre-line text-sm leading-7 text-zinc-700">{opportunity.supportDetails}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[var(--color-mist)]">
        <div className="editorial-band-inner">
          <h2 className="text-5xl font-bold tracking-tight sm:text-6xl">{copy.preparation}</h2>
          <div className="mt-12 grid gap-10 md:grid-cols-2">
            <TextList title={copy.requirements} items={opportunity.requirements} empty={unknown} />
            <TextList title={copy.eligibility} items={opportunity.eligibility} empty={unknown} />
          </div>
          <div className="mt-10 grid gap-4 border-t border-black/20 pt-6 text-sm sm:grid-cols-3">
            <p>{copy.international}: <strong>{yesNoUnknown(opportunity.acceptsInternational)}</strong></p>
            <p>{copy.students}: <strong>{yesNoUnknown(opportunity.acceptsStudents)}</strong></p>
            <p>{copy.suitableEmerging}: <strong>{yesNoUnknown(opportunity.suitableForEmergingArtists)}</strong></p>
          </div>
        </div>
      </section>

      <section className="bg-[var(--color-paper)]">
        <div className="editorial-band-inner grid gap-12 lg:grid-cols-[1.2fr_0.8fr]">
          <article>
            <div className="flex items-center gap-3">
              <HostIcon className="size-5" />
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-zinc-600">{copy.organization}</p>
            </div>
            <h2 className="mt-5 text-4xl font-bold tracking-tight">{opportunity.organizationName}</h2>
            <p className="mt-6 text-sm leading-7 text-zinc-700">{opportunity.organizationDescription}</p>
            {opportunity.organizationWebsiteUrl ? <a
              href={opportunity.organizationWebsiteUrl}
              target="_blank"
              rel="noreferrer"
              className="text-arrow-action mt-5 text-zinc-950"
            >
              {opportunity.officialOrganizationName || opportunity.organizationName}
              <ArrowUpRight className="size-4" />
            </a> : null}
          </article>

          <TextList title={copy.risks} items={opportunity.riskNotes} empty={copy.notStated} />
        </div>
      </section>
    </div>
  );
}

function TextList({ title, items, empty }: { title: string; items: string[]; empty: string }) {
  return (
    <article className="border-t border-black/25 py-6">
      <h3 className="text-2xl font-bold">{title}</h3>
      {items.length ? (
        <ul className="mt-5">
          {items.map((item) => (
            <li key={item} className="border-t border-black/15 py-3 text-sm leading-7 text-zinc-700">
              {item}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-5 text-sm text-zinc-600">{empty}</p>
      )}
    </article>
  );
}

export default async function OpportunityDetailPage({ params }: OpportunityDetailPageProps) {
  const { slug } = await params;
  const opportunity = await getPublishedOpportunityBySlug(slug, "zh");
  if (!opportunity) notFound();
  return <OpportunityDetailPageView opportunity={opportunity} locale="zh" />;
}
