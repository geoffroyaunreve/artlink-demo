import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { getOpportunityBySlug, projectMatches } from "@/data/mockData";
import { FavoriteButton } from "@/components/FavoriteButton";
import { PortfolioMatchFlow } from "@/components/PortfolioMatchFlow";
import type { Locale } from "@/i18n/config";
import { localizeHref } from "@/i18n/config";
import { getLocalizedOpportunity, translateOpportunityTerm } from "@/legacy/opportunities/mockAdapter";

export const metadata = {
  title: "我的匹配 | Residency Lab 驻留实验室",
};

const matchReasonsEn: Record<string, string[]> = {
  "shoreline-asian-young-artists": ["Strong fit for moving image and installation", "No application fee and accommodation provided", "Open to emerging artists from China"],
  "river-city-research-residency": ["Research themes align with urban public space", "Chinese-language materials accepted", "Suitable for a limited budget"],
  "nordic-media-lab": ["Strong new-media alignment", "Equipment support is clearly listed", "Programme fee and visa costs need review"],
  "south-studio-first-residency": ["Designed for a first residency", "Chinese-language application", "Mentoring and workspace provided"],
};

export function MatchesPageView({ locale }: { locale: Locale }) {
  const copy = locale === "en" ? {
    title: "My residency matches",
    description: "A match is more than visual style. We consider medium, themes, career stage, budget, language, accommodation, deadlines and whether the application is realistically achievable.",
    recommendations: "Recommended matches",
    basedOn: "Based on your residency profile",
    match: "Match",
    detail: "Review this match",
  } : {
    title: "我的驻留匹配",
    description: "匹配分不是只看作品风格，而是同时评估媒介、主题、艺术家阶段、预算、语言、住宿、截止日期和申请材料可行性。",
    recommendations: "匹配推荐",
    basedOn: "基于你的匹配资料",
    match: "匹配度",
    detail: "查看匹配详情",
  };
  return (
    <div>
      <section className="bg-[var(--color-clay)]">
        <div className="editorial-band-inner">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-zinc-700">Match Review</p>
          <h1 className="mt-5 max-w-4xl text-5xl font-bold leading-[1.05] tracking-tight sm:text-6xl">{copy.title}</h1>
          <p className="mt-6 max-w-3xl text-base leading-8 text-zinc-700">
            {copy.description}
          </p>
        </div>
      </section>

      <PortfolioMatchFlow locale={locale} />

      <section id="match-recommendations" className="scroll-mt-28 bg-[var(--tone-clay-soft)]">
        <div className="editorial-band-inner">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-zinc-600">Recommended matches</p>
          <h2 className="mt-5 text-4xl font-bold tracking-tight sm:text-5xl">{copy.recommendations}</h2>
          <div className="mt-12 grid gap-x-10 gap-y-12 xl:grid-cols-2">
            {projectMatches.map((match) => {
              const opportunity = getOpportunityBySlug(match.opportunitySlug);

              if (!opportunity) {
                return null;
              }
              const displayOpportunity = getLocalizedOpportunity(opportunity, locale);
              const displayReasons = locale === "en" ? matchReasonsEn[match.opportunitySlug] ?? [] : match.reasons;

              return (
                <article key={match.opportunitySlug} className="relative border-t border-black/25 py-7">
                  <div className="grid gap-5 pr-14 sm:grid-cols-[minmax(0,1fr)_auto]">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.12em] text-zinc-500">{copy.basedOn}</p>
                      <h3 className="mt-3 text-2xl font-bold">{displayOpportunity.title}</h3>
                      <p className="mt-3 text-sm text-zinc-600">{displayOpportunity.location} · {displayOpportunity.type} · {displayOpportunity.costLevel}</p>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-zinc-500">{copy.match}</p>
                      <p className="mt-1 text-5xl font-bold tracking-tight">{match.score}%</p>
                    </div>
                  </div>
                  <FavoriteButton slug={opportunity.slug} title={displayOpportunity.title} className="absolute right-0 top-5" locale={locale} />

                  <div className="mt-7 grid md:grid-cols-2">
                    {displayReasons.map((reason) => (
                      <p key={reason} className="flex gap-2 border-t border-black/15 py-4 pr-5 text-sm leading-6 text-zinc-700">
                        <CheckCircle2 className="mt-1 size-4 shrink-0" />
                        {reason}
                      </p>
                    ))}
                  </div>

                  <div className="mt-5 flex flex-wrap gap-y-1">
                    {opportunity.trustTags.slice(0, 4).map((tag) => (
                      <span key={tag} className="bg-[var(--color-sage)] px-3 py-1 text-xs font-bold text-zinc-800">{translateOpportunityTerm(tag, locale, "Information reviewed")}</span>
                    ))}
                  </div>

                  <Link href={localizeHref(`/opportunities/${opportunity.slug}`, locale)} className="text-arrow-action mt-6 text-zinc-950">
                    {copy.detail}
                    <ArrowRight className="size-4" />
                  </Link>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}

export default function MatchesPage() {
  return <MatchesPageView locale="zh" />;
}
