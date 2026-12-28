import { AccountProvider } from "@/components/AccountProvider";
import Link from "@/components/NavigationLink";
import { ArrowRight } from "lucide-react";
import { OpportunityCard } from "@/components/OpportunityCard";
import { HomeGlobeHero } from "@/components/home/HomeGlobeHero";
import { HomeScrollCue } from "@/components/home/HomeScrollCue";
import { ScrollReveal } from "@/components/ScrollReveal";
import { ScrollProgress } from "@/components/ScrollProgress";
import type { Locale } from "@/i18n/config";
import { localizeHref } from "@/i18n/config";
import { getHomeCatalogData } from "@/modules/opportunities/service";

export const dynamic = "force-dynamic";

export async function HomePageView({ locale }: { locale: Locale }) {
  const { featuredResidencies, globe, stats } = await getHomeCatalogData(locale);
  const copy = locale === "en" ? {
    heroTitle: "Find artist residencies that genuinely fit.",
    heroDescription: "Residency Lab brings together artist residencies with clear source and verification labels, alongside known fees, accommodation, languages, eligibility and deadlines. Explore opportunities in relation to your practice, career stage, budget and application readiness.",
    browse: "Browse all opportunities",
    prepare: "Prepare materials",
    featuredTitle: "Curated residencies",
    more: "View more",
  } : {
    heroTitle: "为青年艺术家匹配可信驻留机会。",
    heroDescription: "汇集国内外驻留机会，清楚标注来源、核实等级以及已知的费用、住宿、语言、资格与截止日期；结合自己的创作媒介、阶段、预算和申请条件，找到值得进一步了解的项目。",
    browse: "浏览全部项目",
    prepare: "准备申请材料",
    featuredTitle: "精选驻留机会",
    more: "查看更多",
  };
  const globeStats = locale === "en" ? [
    { value: stats.opportunityCount, label: "Open opportunities" },
    { value: stats.organizationCount, label: "Organizations with open opportunities" },
    { value: stats.countryCount, label: "Countries and regions covered" },
    { value: stats.newThisMonthCount, label: "New opportunities this month" },
  ] : [
    { value: stats.opportunityCount, label: "个开放机会" },
    { value: stats.organizationCount, label: "家有开放机会的机构" },
    { value: stats.countryCount, label: "个覆盖国家与地区" },
    { value: stats.newThisMonthCount, label: "个本月新增项目" },
  ];
  return (
    <div className="home-page">
      <ScrollReveal />

      <section id="home-intro" className="text-white">
        <div className="home-intro-copy">
          <div className="editorial-band-inner !pt-6 !pb-0 lg:!pt-8">
            <div className="lg:max-w-[68%]">
              <div className="flex flex-col justify-center pt-2 pb-10 lg:pt-6 lg:pb-16">
                <h1 className="max-w-5xl text-5xl font-bold leading-[1.03] tracking-tight sm:text-6xl lg:text-7xl">
                  {copy.heroTitle}
                </h1>
                <div className="home-intro-actions mt-8 flex flex-wrap gap-x-8 gap-y-3">
                  <Link href={localizeHref("/opportunities", locale)} className="text-arrow-action">
                    {copy.browse}
                    <ArrowRight className="size-4" />
                  </Link>
                  <Link href={localizeHref("/applications", locale)} className="text-arrow-action">
                    {copy.prepare}
                    <ArrowRight className="size-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
        <HomeGlobeHero locale={locale} markers={globe} />
        <div className="home-globe-stats">
          <div className="editorial-band-inner !pt-0 !pb-8 lg:!pb-12">
            <div className="home-globe-stats-grid">
              {globeStats.map((stat) => (
                <div className="home-globe-stats-item" key={stat.label}>
                  <strong>{stat.value}</strong>
                  <span>{stat.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <HomeScrollCue locale={locale} />
      </section>

      <section id="home-next-section" className="bg-[var(--color-paper)]" data-scroll-reveal="">
        <div className="editorial-band-inner">
          <p className="mb-8 max-w-3xl text-base leading-8 text-zinc-700">{copy.heroDescription}</p>
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <h2 className="text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
              {copy.featuredTitle}
            </h2>
            <div className="shrink-0">
              <Link href={localizeHref("/opportunities", locale)} className="text-arrow-action text-zinc-950">
                {copy.more}
                <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>
          <div
            id="featured-residency-rail"
            className="mt-12 snap-x snap-mandatory overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            <AccountProvider>
              <div className="flex min-w-max gap-6">
                {featuredResidencies.map((opportunity) => (
                  <div
                    key={opportunity.slug}
                    className="w-[78vw] max-w-[330px] shrink-0 snap-start sm:w-[310px] lg:w-[330px]"
                  >
                    <OpportunityCard
                      opportunity={opportunity}
                      compact
                      appearance="editorial"
                      className="h-full"
                      locale={locale}
                    />
                  </div>
                ))}
              </div>
            </AccountProvider>
          </div>
          <ScrollProgress targetId="featured-residency-rail" />
        </div>
      </section>
    </div>
  );
}

export default async function Home() {
  return <HomePageView locale="zh" />;
}
