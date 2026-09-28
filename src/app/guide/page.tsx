import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { costFactors, guideSections, matchDimensions } from "@/data/mockData";
import type { Locale } from "@/i18n/config";
import { localizeHref } from "@/i18n/config";

export const metadata = {
  title: "驻留指南 | Residency Lab 驻留实验室",
};

const guideSectionsEn = [
  { title: "How to assess whether a residency is credible", text: "Look for a clear institutional background, previous residents, fees, accommodation, copyright terms and contact details. Specific information generally means lower application risk." },
  { title: "How to control costs on a first residency", text: "Prioritise programmes with no application fee, clear accommodation and manageable language requirements, then assess travel, visas, insurance and materials." },
  { title: "When to start preparing materials", text: "Aim to finish the portfolio and statement three to four weeks before the deadline, and the proposal two weeks before. References and translated materials need more lead time." },
  { title: "How to read an international residency", text: "Look beyond the programme name: decide whether it expects research, production, community collaboration or a final exhibition, and whether that suits your current stage." },
];

const matchDimensionsEn = [
  { title: "Medium", text: "Moving image, installation, new media, painting, sound, performance, photography, writing, curating and more." },
  { title: "Themes", text: "Urban life, the body, technology, ecology, identity, memory, public space and community practice." },
  { title: "Career stage", text: "Students, recent graduates, emerging artists, independent practitioners and artists with previous residency experience." },
  { title: "Practical conditions", text: "Fees, accommodation, travel, language, visas, duration, in-person commitments and studio provision." },
  { title: "Application feasibility", text: "Material readiness, deadline, competitiveness, international eligibility and first-residency accessibility." },
];

const costFactorsEn = ["Application fee", "Programme fee", "Accommodation included", "Studio provided", "Travel reimbursement", "Living stipend", "Visa and insurance costs", "Self-funded production", "Public sharing or final exhibition requirement"];

export function GuidePageView({ locale }: { locale: Locale }) {
  const copy = locale === "en" ? {
    title: "A practical guide to artist residencies",
    description: "A residency is more than its location or reputation. Understand the programme model, true cost, language, materials and whether it fits your current practice.",
    questions: "Five questions to ask before matching",
    costs: "True-cost checklist",
    browse: "Browse residencies",
  } : {
    title: "用中文语境理解驻留申请",
    description: "驻留不是只看地点和名气。更重要的是判断项目类型、成本结构、语言要求、申请材料和自己的创作阶段是否匹配。",
    questions: "匹配前需要先问自己的 5 个问题",
    costs: "真实成本检查清单",
    browse: "浏览驻留机会",
  };
  const displaySections = locale === "en" ? guideSectionsEn : guideSections;
  const displayDimensions = locale === "en" ? matchDimensionsEn : matchDimensions;
  const displayCosts = locale === "en" ? costFactorsEn : costFactors;
  return (
    <div>
      <section className="bg-[var(--color-paper)]">
        <div className="editorial-band-inner">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-zinc-700">Residency Guide</p>
          <h1 className="mt-5 max-w-4xl text-5xl font-bold leading-[1.05] tracking-tight sm:text-6xl">{copy.title}</h1>
          <p className="mt-6 max-w-3xl text-base leading-8 text-zinc-700">
            {copy.description}
          </p>
        </div>
      </section>

      <section className="bg-[var(--tone-paper-soft)]">
        <div className="editorial-band-inner">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-zinc-600">Before applying</p>
          <div className="mt-8 grid gap-x-10 gap-y-10 md:grid-cols-2">
            {displaySections.map((section) => (
              <article key={section.title} className="border-t border-black/25 py-6">
                <h2 className="text-2xl font-bold">{section.title}</h2>
                <p className="mt-4 text-sm leading-7 text-zinc-600">{section.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[var(--color-sand)]">
        <div className="editorial-band-inner">
          <h2 className="max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">{copy.questions}</h2>
          <div className="mt-12 grid border-t border-black/25 sm:grid-cols-2 lg:grid-cols-5">
            {displayDimensions.map((dimension, index) => (
              <div key={dimension.title} className="border-b border-black/20 py-6 pr-5 lg:border-r lg:px-5 lg:first:pl-0 lg:last:border-r-0">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-bold text-zinc-600">0{index + 1}</span>
                  <CheckCircle2 className="size-4" />
                </div>
                <h3 className="mt-6 text-lg font-bold">{dimension.title}</h3>
                <p className="mt-3 text-sm leading-6 text-zinc-600">{dimension.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[var(--color-lilac)]">
        <div className="editorial-band-inner">
          <h2 className="text-4xl font-bold tracking-tight sm:text-5xl">{copy.costs}</h2>
          <div className="mt-10 grid border-t border-black/25 sm:grid-cols-2 lg:grid-cols-3">
            {displayCosts.map((factor) => (
              <div key={factor} className="border-b border-black/20 py-4 pr-5 text-sm text-zinc-700 lg:border-r lg:px-5 lg:first:pl-0 lg:nth-[3n]:border-r-0">
                {factor}
              </div>
            ))}
          </div>
          <Link href={localizeHref("/opportunities", locale)} className="text-arrow-action mt-10 text-zinc-950">
            {copy.browse}
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}

export default function GuidePage() {
  return <GuidePageView locale="zh" />;
}
