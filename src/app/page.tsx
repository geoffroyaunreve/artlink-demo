import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import {
  ArrowRight,
  ChevronDown,
} from "lucide-react";
import {
  applicationItems,
  getOpportunityBySlug,
  matchDimensions,
  projectMatches,
} from "@/data/mockData";
import { OpportunityCard } from "@/components/OpportunityCard";
import { HomeGlobeHero } from "@/components/home/HomeGlobeHero";
import { HomeScrollCue } from "@/components/home/HomeScrollCue";
import { ScrollReveal } from "@/components/ScrollReveal";
import { ScrollProgress } from "@/components/ScrollProgress";
import { WaitlistForm } from "@/components/WaitlistForm";
import type { Locale } from "@/i18n/config";
import { localizeHref } from "@/i18n/config";
import {
  getLocalizedOpportunity,
} from "@/legacy/opportunities/mockAdapter";
import { getHomeCatalogData } from "@/modules/opportunities/service";

export const dynamic = "force-dynamic";

const textAction = "text-arrow-action text-zinc-950";

function revealStyle(step: number): CSSProperties {
  return { "--reveal-step": step } as CSSProperties;
}

type SectionHeadingProps = {
  title: string;
  description?: string;
  prominent?: boolean;
  compact?: boolean;
  action?: ReactNode;
};

function SectionHeading({
  title,
  description,
  prominent = false,
  compact = false,
  action,
}: SectionHeadingProps) {
  return (
    <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
      <div className="max-w-5xl">
        <h2
          className={
            prominent
              ? "text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl"
              : compact
                ? "text-3xl font-bold tracking-tight sm:text-4xl"
                : "text-4xl font-bold tracking-tight sm:text-5xl"
          }
        >
          {title}
        </h2>
        {description ? (
          <p className="mt-5 max-w-3xl text-sm leading-7 text-zinc-700">
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

const homeMatchDimensionsEn = [
  { title: "Medium", text: "Moving image, installation, new media, painting, sound, performance, photography, writing, curating and more." },
  { title: "Themes", text: "Urban life, the body, technology, ecology, identity, memory, public space and community practice." },
  { title: "Career stage", text: "Students, recent graduates, emerging artists, independent practitioners and artists with residency experience." },
  { title: "Practical conditions", text: "Fees, accommodation, travel, language, visas, duration, in-person commitments and studio provision." },
  { title: "Application feasibility", text: "Material readiness, deadline, competitiveness, international eligibility and first-residency accessibility." },
];

const homeMatchReasonsEn: Record<string, string[]> = {
  "shoreline-asian-young-artists": ["Moving image and installation fit", "No application fee and accommodation provided", "Open to emerging artists from China"],
  "river-city-research-residency": ["Strong urban public-space research fit", "Chinese-language materials accepted", "Suitable for a limited budget"],
  "nordic-media-lab": ["New-media focus", "Clear equipment support", "Programme fee and visa costs need review"],
};

export async function HomePageView({ locale }: { locale: Locale }) {
  const { featuredResidencies, globe, stats } = await getHomeCatalogData(locale);
  const topMatches = projectMatches.slice(0, 3);
  const activeApplication = applicationItems[0];
  const activeOpportunity = activeApplication
    ? getOpportunityBySlug(activeApplication.opportunitySlug)
    : null;
  const copy = locale === "en" ? {
    heroTitle: "Find artist residencies that genuinely fit.",
    heroDescription: "Residency Lab brings together artist residencies with clear source and verification labels, alongside known fees, accommodation, languages, eligibility and deadlines. Explore opportunities in relation to your practice, career stage, budget and application readiness.",
    start: "Start matching",
    prepare: "Prepare materials",
    featuredTitle: "Curated residencies",
    featuredDescription: "Compare costs, accommodation, language and eligibility before deciding where to invest your application time.",
    more: "View more",
    workflowTitle: "From discovery to submission.",
    workflowDescription: "Keep programme research, matching rationale, materials, submission status and outcomes on one application timeline.",
    applications: "View applications",
    currentApplication: "Current application example",
    deadline: "deadline",
    inPreparation: "In preparation",
    next: "Next step: Complete the English project proposal and confirm the insurance budget.",
    notStarted: "Not started",
    materialNames: ["Portfolio", "Artist Statement", "CV", "Project Proposal", "Reference"],
    materialNotes: ["Complete; prepare a compressed English version", "English edit required", "Add 2025 project experience", "Strengthen the local context", "Not started"],
    matchesTitle: "My matches",
    matchesDescription: "Understand why an opportunity fits before adding it to your list. Matching considers practice, career stage, budget, language and eligibility together.",
    all: "View all",
    basedOn: "Based on your residency profile",
    matchDetail: "Review match",
    logicTitle: "We do not simply recommend residencies—we assess whether they work for you.",
    logicDescription: "The matching model considers practice, experience, budget, language, timing and programme conditions together.",
    costsTitle: "See the true cost behind a residency",
    costsDescription: "Review fees, accommodation, travel, visas, insurance, production and public-programme commitments before submitting.",
    betaTitle: "Join private testing",
    betaDescription: "Tell us about your practice and application needs to test residency matching, material reminders and application tracking first.",
  } : {
    heroTitle: "为青年艺术家匹配可信驻留机会。",
    heroDescription: "汇集国内外驻留机会，清楚标注来源、核实等级以及已知的费用、住宿、语言、资格与截止日期；结合自己的创作媒介、阶段、预算和申请条件，找到值得进一步了解的项目。",
    start: "开始匹配",
    prepare: "准备申请材料",
    featuredTitle: "精选驻留机会",
    featuredDescription: "每个项目都标注成本、住宿、语言和申请资格，先看清条件，再决定是否投入申请时间。",
    more: "查看更多",
    workflowTitle: "从发现驻留，到完成申请。",
    workflowDescription: "把项目理解、匹配理由、材料准备、提交状态和结果复盘放在同一条申请线里，减少错过截止日期和临时补材料的风险。",
    applications: "查看申请清单",
    currentApplication: "当前申请示例",
    deadline: "截止",
    inPreparation: activeApplication?.status ?? "准备中",
    next: activeApplication ? `下一步：${activeApplication.nextAction}` : "",
    notStarted: "未准备",
    materialNames: activeApplication?.materialProgress.map((material) => material.name) ?? [],
    materialNotes: activeApplication?.materialProgress.map((material) => material.note) ?? [],
    matchesTitle: "我的匹配",
    matchesDescription: "先看为什么适合，再决定是否加入申请清单。匹配结果会同时考虑作品媒介、创作阶段、预算、语言和申请条件。",
    all: "查看全部",
    basedOn: "基于你的匹配资料",
    matchDetail: "查看匹配详情",
    logicTitle: "我们不是简单推荐驻留，而是判断它是否真的适合你。",
    logicDescription: "平台不是只看作品风格，而是综合作品、履历、预算、语言、时间和项目条件进行匹配。",
    costsTitle: "看清驻留背后的真实成本",
    costsDescription: "申请前先判断费用、住宿、交通、签证、保险、制作材料和公共分享要求，避免在提交后才发现不适合自己的现实条件。",
    betaTitle: "加入内测",
    betaDescription: "留下你的创作方向与申请需求，优先体验驻留匹配、材料提醒和申请进度追踪。我们会优先邀请正在准备驻留申请的创作者。",
  };
  const costGroupsZh = [
    {
      title: "申请与项目费用",
      items: ["申请费", "项目费", "是否需要自费制作作品"],
    },
    {
      title: "空间与生活支持",
      items: ["住宿是否包含", "工作室是否提供", "是否提供生活补贴"],
    },
    {
      title: "跨境与保险成本",
      items: ["交通是否报销", "签证与保险成本"],
    },
    {
      title: "项目义务",
      items: ["是否要求公共分享或最终展示"],
    },
  ];
  const costGroupsEn = [
    { title: "Application and programme fees", items: ["Application fee", "Programme fee", "Self-funded production"] },
    { title: "Space and living support", items: ["Accommodation included", "Studio provided", "Living stipend"] },
    { title: "Travel and administration", items: ["Travel reimbursement", "Visa and insurance costs"] },
    { title: "Programme commitments", items: ["Public sharing or final exhibition requirements"] },
  ];
  const costGroups = locale === "en" ? costGroupsEn : costGroupsZh;
  const displayDimensions = locale === "en" ? homeMatchDimensionsEn : matchDimensions;
  const displayActiveOpportunity = activeOpportunity ? getLocalizedOpportunity(activeOpportunity, locale) : null;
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
          <div className="editorial-band-inner !pt-10 !pb-0 lg:!pt-14">
            <div className="lg:max-w-[68%]">
              <div className="flex flex-col justify-center py-4 lg:py-12">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/75">
                  Residency Application Assistant
                </p>
                <h1 className="mt-6 max-w-5xl text-5xl font-bold leading-[1.03] tracking-tight sm:text-6xl lg:text-7xl xl:text-8xl">
                  {copy.heroTitle}
                </h1>
                <p className="mt-7 max-w-3xl text-base leading-8 text-white/75">
                  {copy.heroDescription}
                </p>
                <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3">
                  <Link href={localizeHref("/matches", locale)} className="text-arrow-action">
                    {copy.start}
                    <ArrowRight className="size-4" />
                  </Link>
                  <Link href={localizeHref("/materials", locale)} className="text-arrow-action">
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

      <section id="home-next-section" className="bg-[var(--color-paper)]" data-scroll-reveal="" style={revealStyle(0)}>
        <div className="editorial-band-inner">
          <SectionHeading
            title={copy.featuredTitle}
            description={copy.featuredDescription}
            prominent
            action={
              <Link href={localizeHref("/opportunities", locale)} className={textAction}>
                {copy.more}
                <ArrowRight className="size-4" />
              </Link>
            }
          />
          <div
            id="featured-residency-rail"
            className="mt-12 snap-x snap-mandatory overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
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
          </div>
          <ScrollProgress targetId="featured-residency-rail" />
        </div>
      </section>

      <section className="bg-[var(--color-mist)]" data-scroll-reveal="" style={revealStyle(1)}>
        <div className="editorial-band-inner">
          <SectionHeading
            title={copy.workflowTitle}
            description={copy.workflowDescription}
            prominent
            action={
              <Link href={localizeHref("/applications", locale)} className={textAction}>
                {copy.applications}
                <ArrowRight className="size-4" />
              </Link>
            }
          />

          {activeOpportunity ? (
            <div className="mt-14 grid gap-10 border-t border-black/25 pt-8 xl:grid-cols-[0.8fr_1.2fr]">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-600">
                  {copy.currentApplication}
                </p>
                <h3 className="mt-3 text-3xl font-bold tracking-tight">
                  {displayActiveOpportunity?.title}
                </h3>
                <p className="mt-3 text-sm leading-6 text-zinc-700">
                  {displayActiveOpportunity?.location} · {copy.deadline} {activeOpportunity.deadline} · {displayActiveOpportunity?.costLevel}
                </p>
                <p className="mt-7 text-5xl font-bold tracking-tight">
                  {copy.inPreparation}
                </p>
                <p className="mt-5 text-sm leading-7 text-zinc-700">
                  {copy.next}
                </p>
              </div>

              <div className="grid gap-x-6 md:grid-cols-2">
                {activeApplication.materialProgress.map((material, index) => (
                  <div key={material.name} className="border-t border-black/20 py-5">
                    <div className="flex justify-between gap-3 text-sm font-semibold">
                      <span>{copy.materialNames[index]}</span>
                      <span>{material.progress ? `${material.progress}%` : copy.notStarted}</span>
                    </div>
                    <div className="mt-4 h-1 bg-black/10">
                      <div className="h-1 bg-[var(--color-ink)]" style={{ width: `${material.progress}%` }} />
                    </div>
                    <p className="mt-3 text-xs leading-5 text-zinc-700">{copy.materialNotes[index]}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </section>

      <section className="bg-[var(--color-clay)]" data-scroll-reveal="" style={revealStyle(2)}>
        <div className="editorial-band-inner">
          <SectionHeading
            title={copy.matchesTitle}
            description={copy.matchesDescription}
            action={
              <Link href={localizeHref("/matches", locale)} className={textAction}>
                {copy.all}
                <ArrowRight className="size-4" />
              </Link>
            }
          />
          <div className="mt-12 grid gap-8 xl:grid-cols-3">
            {topMatches.map((match) => {
              const opportunity = getOpportunityBySlug(match.opportunitySlug);
              if (!opportunity) return null;
              const displayOpportunity = getLocalizedOpportunity(opportunity, locale);
              const displayReasons = locale === "en" ? homeMatchReasonsEn[match.opportunitySlug] ?? [] : match.reasons;

              return (
                <Link
                  key={match.opportunitySlug}
                  href={localizeHref("/matches", locale)}
                  className="group border-t border-black/25 py-6"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.12em] text-zinc-700">
                        {copy.basedOn}
                      </p>
                      <h3 className="mt-4 text-2xl font-bold tracking-tight">
                        {displayOpportunity.title}
                      </h3>
                    </div>
                    <p className="text-4xl font-bold tracking-tight">{match.score}%</p>
                  </div>
                  <p className="mt-6 text-sm leading-7 text-zinc-700">
                    {displayReasons.join(" / ")}
                  </p>
                  <span className="text-arrow-action mt-4">
                    {copy.matchDetail}
                    <ArrowRight className="size-4" />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="bg-[var(--color-sand)]" data-scroll-reveal="" style={revealStyle(3)}>
        <div className="editorial-band-inner">
          <SectionHeading
            title={copy.logicTitle}
            description={copy.logicDescription}
            prominent
          />
          <div className="mt-14 grid gap-x-7 md:grid-cols-2 xl:grid-cols-5">
            {displayDimensions.map((dimension) => {
              return (
                <details key={dimension.title} className="group border-t border-black/25 py-6">
                  <summary className="cursor-pointer list-none">
                    <div className="flex items-center justify-between gap-4">
                      <h3 className="text-2xl font-bold tracking-tight">{dimension.title}</h3>
                      <ChevronDown
                        className="size-5 shrink-0 transition-transform duration-200 group-open:rotate-180"
                        aria-hidden="true"
                      />
                    </div>
                  </summary>
                  <p className="mt-5 text-sm leading-7 text-zinc-700">{dimension.text}</p>
                </details>
              );
            })}
          </div>
        </div>
      </section>

      <section className="bg-[var(--color-lilac)]" data-scroll-reveal="" style={revealStyle(4)}>
        <div className="editorial-band-inner">
          <SectionHeading
            title={copy.costsTitle}
            description={copy.costsDescription}
          />
          <div className="mt-12 grid gap-x-7 md:grid-cols-2 xl:grid-cols-4">
            {costGroups.map((group) => (
              <article key={group.title} className="border-t border-black/25 py-6">
                <h3 className="text-xl font-bold">{group.title}</h3>
                <ul className="mt-6 space-y-3 text-sm leading-6 text-zinc-700">
                  {group.items.map((item) => <li key={item}>{item}</li>)}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[var(--color-charcoal)] text-white">
        <div className="editorial-band-inner">
          <div className="grid gap-12 xl:grid-cols-[0.9fr_1.1fr] xl:items-start">
            <div>
              <h2 className="text-5xl font-bold tracking-tight sm:text-6xl">{copy.betaTitle}</h2>
              <p className="mt-6 max-w-2xl text-sm leading-7 text-zinc-300">
                {copy.betaDescription}
              </p>
            </div>
            <WaitlistForm compact locale={locale} />
          </div>
        </div>
      </section>
    </div>
  );
}

export default async function Home() {
  return <HomePageView locale="zh" />;
}
