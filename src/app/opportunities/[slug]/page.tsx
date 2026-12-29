import { ApplicationButton } from "@/components/ApplicationButton";
import { AccountProvider } from "@/components/AccountProvider";
import type { Metadata } from "next";
import Link from "@/components/NavigationLink";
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
import { InfoDisclosure } from "@/components/InfoDisclosure";
import { ExpandableDetailText } from "@/components/ExpandableDetailText";
import { FavoriteButton } from "@/components/FavoriteButton";
import { ResidencyArtwork } from "@/components/ResidencyArtwork";
import { StatusBadge } from "@/components/StatusBadge";
import { OpportunityVerification } from "@/components/OpportunityVerification";
import type { Locale } from "@/i18n/config";
import { contactPhoneHref } from "@/modules/collection/contacts";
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
  const yesNoUnknown = (value: boolean | null, restricted?: boolean) => (
    value === null ? restricted ? (locale === "zh" ? "有条件限制，见申请资格" : "Restricted, see eligibility") : unknown : value ? copy.yes : copy.no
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
      label: opportunity.applicationLanguages.length ? copy.applicationLanguages : opportunity.requiredSpokenLanguages?.length ? copy.requiredSpokenLanguages : opportunity.programmeLanguages?.length ? copy.programmeLanguages : copy.applicationLanguages,
      value: (opportunity.applicationLanguages.length ? opportunity.applicationLanguages : opportunity.requiredSpokenLanguages?.length ? opportunity.requiredSpokenLanguages : opportunity.programmeLanguages ?? []).map((item) => item.label).join(" / ") || unknown,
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

          <AccountProvider>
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
                <OpportunityVerification opportunity={opportunity} locale={locale} showExplanation />
                <p className="mt-6 max-w-3xl text-base leading-8 text-zinc-700">
                  {opportunity.summary}
                </p>
                {opportunity.disciplines.length ? (
                  <p className="mt-4 text-sm leading-7 text-zinc-700">
                    <span className="font-semibold">{copy.discipline}: </span>
                    {opportunity.disciplines.map((item) => item.label).join(" · ")}
                  </p>
                ) : null}
                {opportunity.status === "closed" ? (
                  <p className="mt-8 text-sm font-semibold text-zinc-700">{copy.closed}</p>
                ) : <div className="mt-8 flex flex-wrap items-center gap-3">
                  <a
                    href={opportunity.applicationUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex w-fit items-center gap-2 bg-zinc-950 px-5 py-3 text-sm font-semibold text-white"
                  >
                    {opportunity.verificationStatus === "source_listed" ? copy.sourceApplication : copy.apply}
                    <ArrowUpRight className="size-4" />
                  </a>
                  <ApplicationButton slug={opportunity.slug} locale={locale} />
                </div>}
              </div>

              <div className="relative min-h-[360px] overflow-hidden lg:min-h-[560px]">
                <FavoriteButton slug={opportunity.slug} title={opportunity.title} locale={locale} className="absolute! top-4 right-4 z-10" />
                <ResidencyArtwork
                  slug={opportunity.slug}
                  categoryCode={opportunity.category.code}
                  categoryLabel={opportunity.category.label}
                />
              </div>
            </div>
          </AccountProvider>
        </div>
      </section>

      <section className="border-t border-black/15 bg-white">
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
                  <p className="mt-4 text-base font-bold [overflow-wrap:anywhere]">{fact.value}</p>
                </div>
              );
            })}
          </div>

          <div className="mt-16 grid gap-12 lg:grid-cols-[1.2fr_0.8fr]">
            <article>
              <h2 className="text-4xl font-bold tracking-tight">{copy.overview}</h2>
              <ExpandableDetailText text={opportunity.description} locale={locale} sourceUrl={opportunity.sourceUrl} className="mt-6 text-base leading-8 text-zinc-700" />
            </article>

            <aside className="border-t border-black/25 py-6">
              <InfoDisclosure description={opportunity.deadlineUncertaintyNote} label={copy.deadlineExplanation}>
                <h2 className="text-2xl font-bold">{opportunity.verificationStatus === "source_listed" ? copy.sourceDeadline : copy.deadline}</h2>
              </InfoDisclosure>
              <p className="mt-5 text-lg font-semibold">{opportunity.deadlineRawText}</p>
              {opportunity.deadlineNotes ? (
                <ExpandableDetailText text={opportunity.deadlineNotes} locale={locale} sourceUrl={opportunity.sourceUrl} className="mt-3 text-sm leading-7 text-zinc-700" />
              ) : null}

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

      <section className="border-t border-black/15 bg-white">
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
              <ExpandableDetailText text={opportunity.costDetails} locale={locale} sourceUrl={opportunity.sourceUrl} className="mt-4 text-sm leading-7 text-zinc-700" />
            </div>
            <div>
              <h3 className="text-2xl font-bold">{copy.programmeSupport}</h3>
              <ExpandableDetailText text={opportunity.supportDetails} locale={locale} sourceUrl={opportunity.sourceUrl} className="mt-4 text-sm leading-7 text-zinc-700" />
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-black/15 bg-white">
        <div className="editorial-band-inner">
          <h2 className="text-5xl font-bold tracking-tight sm:text-6xl">{copy.preparation}</h2>
          <div className="mt-12 grid gap-10 md:grid-cols-2">
            <TextList title={copy.requirements} items={opportunity.requirements} locale={locale} sourceUrl={opportunity.sourceUrl} empty={unknown} />
            <TextList title={copy.eligibility} items={opportunity.eligibility} locale={locale} sourceUrl={opportunity.sourceUrl} empty={unknown} />
          </div>
          <div className="mt-10 grid gap-4 border-t border-black/20 pt-6 text-sm sm:grid-cols-3">
            <p>{copy.international}: <strong>{yesNoUnknown(opportunity.acceptsInternational, opportunity.internationalRestricted)}</strong></p>
            <p>{copy.students}: <strong>{yesNoUnknown(opportunity.acceptsStudents, opportunity.studentRestricted)}</strong></p>
            <p>{copy.suitableEmerging}: <strong>{yesNoUnknown(opportunity.suitableForEmergingArtists, opportunity.emergingRestricted)}</strong></p>
          </div>
        </div>
      </section>

      <section className="border-t border-black/15 bg-white">
        <div className="editorial-band-inner grid gap-12 lg:grid-cols-[1.2fr_0.8fr]">
          <article>
            <div className="flex items-center gap-3">
              <HostIcon className="size-5" />
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-zinc-600">{copy.organization}</p>
            </div>
            <h2 className="mt-5 text-4xl font-bold tracking-tight">{opportunity.organizationName}</h2>
            {opportunity.contacts.emails.length || opportunity.contacts.phones.length ? (
              <dl className="mt-4 space-y-2 text-sm leading-6 text-zinc-700">
                {opportunity.contacts.emails.map(email => (
                  <div key={email} className="flex flex-wrap gap-x-2">
                    <dt className="font-semibold">{copy.contactEmail}</dt>
                    <dd className="min-w-0 [overflow-wrap:anywhere]">
                      <a href={`mailto:${encodeURIComponent(email).replace("%40", "@")}`} className="underline underline-offset-4">{email}</a>
                    </dd>
                  </div>
                ))}
                {opportunity.contacts.phones.map(phone => (
                  <div key={phone} className="flex flex-wrap gap-x-2">
                    <dt className="font-semibold">{copy.contactPhone}</dt>
                    <dd><a href={contactPhoneHref(phone)} className="underline underline-offset-4">{phone}</a></dd>
                  </div>
                ))}
              </dl>
            ) : null}
            <ExpandableDetailText text={opportunity.organizationDescription} locale={locale} sourceUrl={opportunity.organizationWebsiteUrl ?? opportunity.sourceUrl} className="mt-6 text-sm leading-7 text-zinc-700" />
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

          <TextList title={copy.risks} items={opportunity.riskNotes} locale={locale} sourceUrl={opportunity.sourceUrl} empty={copy.notStated} />
        </div>
      </section>
    </div>
  );
}

function TextList({ title, items, empty, locale, sourceUrl }: { title: string; items: string[]; empty: string; locale: Locale; sourceUrl: string }) {
  return (
    <article className="border-t border-black/25 py-6">
      <h3 className="text-2xl font-bold">{title}</h3>
      {items.length ? (
        <ul className="mt-5">
          {items.map((item) => {
            const detailSource = item.match(/^Additional detail source \(not independently verified\): (https:\/\/[a-z0-9.-]+(?:\/[^\s]*)?)$/u)?.[1];
            return (
              <li key={item} className="border-t border-black/15 py-3 text-sm leading-7 text-zinc-700">
                {detailSource ? (
                  <a href={detailSource} target="_blank" rel="noreferrer" className="inline-flex flex-wrap items-center gap-1 underline underline-offset-4 [overflow-wrap:anywhere]">
                    {locale === "zh" ? "补充信息来源" : "Supplementary information source"} · {new URL(detailSource).hostname}
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                  </a>
                ) : <ExpandableDetailText text={item} locale={locale} sourceUrl={sourceUrl} />}
              </li>
            );
          })}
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
