import Link from "next/link";
import { ArrowRight, WandSparkles } from "lucide-react";
import { getOpportunityBySlug, materialGuides } from "@/data/mockData";
import type { Locale } from "@/i18n/config";
import { localizeHref } from "@/i18n/config";
import { getLocalizedOpportunity } from "@/legacy/opportunities/mockAdapter";

export const metadata = {
  title: "材料助手 | Residency Lab 驻留实验室",
};

const exampleOpportunity = getOpportunityBySlug("shoreline-asian-young-artists");

const guidesEn = [
  { title: "Portfolio", description: "Use 10–15 pages to show the work most relevant to the residency rather than including everything.", tips: ["For research residencies, foreground process, writing and lines of enquiry.", "For production residencies, explain dimensions, materials and installation needs.", "For international applications, include English titles, media, dates and concise captions."] },
  { title: "Artist Statement", description: "Explain the questions that sustain your practice, why a residency matters now and how it could move the work forward.", tips: ["Describe the artistic question, not only the visual style.", "Keep the English version direct and avoid unnecessarily complex abstractions.", "Let the statement cover your long-term practice; use the proposal for this specific project."] },
  { title: "CV", description: "Keep it to one or two pages and prioritise education, projects, publications, residencies and public presentations.", tips: ["Recent graduates can include workshops, research projects and substantial course outcomes.", "Keep the Chinese and English versions structurally consistent.", "Do not lead with unrelated part-time work."] },
  { title: "Project Proposal", description: "Set out the research question, method, local context, schedule and intended outcomes.", tips: ["Research programmes need a clear question, method and relationship to place.", "Community programmes benefit from evidence of workshops or collaborative practice.", "Technology-led residencies need realistic equipment and production requirements."] },
  { title: "Work Description", description: "For each work, state the medium, dimensions, year, display format and relationship to your wider enquiry.", tips: ["Be specific and avoid repeating the artist statement.", "For moving-image work, include duration, link and password."] },
  { title: "Budget", description: "Include travel, accommodation gaps, visas, insurance, production materials and everyday living costs.", tips: ["For high-cost programmes, identify a funding route early.", "Do not overlook insurance, local transport or shipping work."] },
  { title: "Recommendation Letter", description: "Approach a tutor, curator or collaborator early and share the programme and deadline clearly.", tips: ["Give your referee the portfolio and a short project summary.", "Allow at least two weeks for international applications."] },
];

export function MaterialsPageView({ locale }: { locale: Locale }) {
  const copy = locale === "en" ? {
    title: "Residency application materials",
    description: "Prepare your portfolio, artist statement, CV, project proposal, budget and references around the requirements of each residency.",
    generated: "Preparation notes generated from the programme type and material requirements",
    advice: [
      "This is an ecology and research-led residency. Use the proposal to articulate your question, method and relationship to the local context.",
      "The programme includes a public sharing. Add relevant workshops, public projects or collaborative experience.",
      "English materials are required. Review both the artist statement and CV before submission.",
    ],
    library: "Application materials library",
    back: "Return to applications",
  } : {
    title: "驻留申请材料助手",
    description: "根据不同驻留项目的要求，提示你如何准备作品集、艺术家陈述、CV、项目计划、预算和推荐信。",
    generated: "系统根据项目类型和材料要求生成准备建议",
    advice: [
      "该项目偏生态与研究型驻留，请在 project proposal 中强调研究问题、方法和当地语境。",
      "该项目要求公共分享，请补充过往公共项目、工作坊或社区协作经验。",
      "该项目要求英文材料，请检查 artist statement 和 CV 的英文版本。",
    ],
    library: "材料准备指南",
    back: "回到申请清单",
  };
  const displayExample = exampleOpportunity ? getLocalizedOpportunity(exampleOpportunity, locale) : null;
  return (
    <div>
      <section className="bg-[var(--color-sage)]">
        <div className="editorial-band-inner">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-zinc-700">Material Assistant</p>
          <h1 className="mt-5 max-w-4xl text-5xl font-bold leading-[1.05] tracking-tight sm:text-6xl">{copy.title}</h1>
          <p className="mt-6 max-w-3xl text-base leading-8 text-zinc-700">
            {copy.description}
          </p>
        </div>
      </section>

      {exampleOpportunity ? (
        <section className="border-t border-black/25 bg-[var(--color-sage)] text-[var(--color-ink)]">
          <div className="editorial-band-inner">
            <div className="flex items-start gap-4">
              <WandSparkles className="mt-1 size-6 shrink-0" />
              <div>
                <p className="text-2xl font-bold">{displayExample?.title}</p>
                <p className="mt-2 text-sm text-zinc-700">{copy.generated}</p>
              </div>
            </div>
            <div className="mt-10 grid border-t border-black/25 md:grid-cols-3">
              {copy.advice.map((advice, index) => (
                <p key={advice} className="border-b border-black/15 py-6 text-sm leading-7 text-zinc-700 md:border-r md:px-6 md:first:pl-0 md:last:border-r-0">
                  <span className="mb-4 block text-xs font-bold text-zinc-600">0{index + 1}</span>
                  {advice}
                </p>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="bg-[var(--color-paper)]">
        <div className="editorial-band-inner">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-zinc-600">Material library</p>
          <h2 className="mt-5 text-4xl font-bold tracking-tight sm:text-5xl">{copy.library}</h2>
          <div className="mt-12 grid gap-x-8 gap-y-12 md:grid-cols-2 xl:grid-cols-3">
            {materialGuides.map((guide, index) => {
              const displayGuide = locale === "en" ? guidesEn[index] : guide;
              return (
              <article key={guide.key} className="border-t border-black/25 py-6">
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-zinc-500">{guide.englishTitle}</p>
                <h3 className="mt-4 text-2xl font-bold">{displayGuide.title}</h3>
                <p className="mt-4 text-sm leading-7 text-zinc-600">{displayGuide.description}</p>
                <ul className="mt-6 text-sm leading-6 text-zinc-700">
                  {displayGuide.tips.map((tip) => (
                    <li key={tip} className="border-t border-black/15 py-3">{tip}</li>
                  ))}
                </ul>
              </article>
              );
            })}
          </div>
          <Link href={localizeHref("/applications", locale)} className="text-arrow-action mt-12 text-zinc-950">
            {copy.back}
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}

export default function MaterialsPage() {
  return <MaterialsPageView locale="zh" />;
}
