import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { WaitlistForm } from "@/components/WaitlistForm";
import type { Locale } from "@/i18n/config";
import { localizeHref } from "@/i18n/config";

export const metadata = {
  title: "开始匹配 | Residency Lab 驻留实验室",
};

const benefits = [
  "完善个人匹配资料，记录媒介、主题、阶段和语言能力。",
  "根据预算、住宿、申请费、签证、语言和截止日期判断驻留是否真的适合。",
  "把 Portfolio、Artist Statement、CV 和 Project Proposal 拆成可追踪的准备任务。",
];

const benefitsEn = [
  "Build a matching profile around your media, themes, career stage and language skills.",
  "Assess whether a residency is realistic across budget, accommodation, fees, visas, language and deadlines.",
  "Turn your portfolio, artist statement, CV and project proposal into trackable preparation tasks.",
];

export function ArtistEntryPageView({ locale }: { locale: Locale }) {
  const copy = locale === "en" ? {
    title: "A residency application companion for emerging artists",
    description: "From finding an opportunity to submitting the application, Residency Lab helps you understand conditions, calculate true costs, prepare materials and keep every deadline visible.",
    audience: "For artists preparing a residency application",
    audienceDescription: "Designed for art students, recent graduates, emerging artists and anyone approaching an international residency for the first time. The goal is not more links—it is a clearer decision about which opportunities deserve your time.",
    browse: "Browse residencies",
    materials: "Prepare materials",
    beta: "Join private matching tests",
    betaDescription: "Tell us about your practice, budget and languages to test residency matching, cost signals and material reminders first.",
  } : {
    title: "中国青年艺术家的驻留申请助手",
    description: "从发现驻留，到完成申请。Residency Lab 驻留实验室帮助你理解项目条件、判断真实成本、准备申请材料，并跟进每一个截止日期。",
    audience: "适合正在准备驻留申请的创作者",
    audienceDescription: "包括艺术学生、刚毕业创作者、青年艺术家和第一次申请海外驻留的人。重点不是收集更多链接，而是判断哪些驻留真正适合自己。",
    browse: "浏览驻留机会",
    materials: "准备申请材料",
    beta: "加入驻留匹配内测",
    betaDescription: "留下你的媒介、预算和语言情况，优先体验驻留匹配评分、成本判断和材料提醒。",
  };
  const displayBenefits = locale === "en" ? benefitsEn : benefits;
  return (
    <div>
      <section className="bg-[var(--color-charcoal)] text-white">
        <div className="editorial-band-inner">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-zinc-400">Artist Residency Access</p>
          <h1 className="mt-5 max-w-4xl text-5xl font-bold leading-[1.05] tracking-tight sm:text-6xl">{copy.title}</h1>
          <p className="mt-6 max-w-3xl text-base leading-8 text-zinc-300">
            {copy.description}
          </p>
        </div>
      </section>

      <section className="bg-[var(--color-sage)]">
        <div className="editorial-band-inner">
          <div className="grid border-t border-black/25 md:grid-cols-3">
            {displayBenefits.map((benefit, index) => (
              <article key={benefit} className="border-b border-black/20 py-6 pr-6 md:border-r md:px-6 md:first:pl-0 md:last:border-r-0">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-bold text-zinc-500">0{index + 1}</span>
                  <CheckCircle2 className="size-5" />
                </div>
                <p className="mt-6 text-sm leading-7 text-zinc-700">{benefit}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[var(--color-charcoal)] text-white">
        <div className="editorial-band-inner">
          <h2 className="text-4xl font-bold tracking-tight sm:text-5xl">{copy.audience}</h2>
          <p className="mt-5 max-w-3xl text-sm leading-7 text-zinc-300">
            {copy.audienceDescription}
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:gap-10">
            <Link href={localizeHref("/opportunities", locale)} className="text-arrow-action">{copy.browse}<ArrowRight className="size-4" /></Link>
            <Link href={localizeHref("/materials", locale)} className="text-arrow-action">{copy.materials}<ArrowRight className="size-4" /></Link>
          </div>
        </div>
      </section>

      <section className="bg-[var(--tone-charcoal-raised)] text-white">
        <div className="editorial-band-inner grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-zinc-400">Private beta</p>
            <h2 className="mt-5 text-4xl font-bold tracking-tight sm:text-5xl">{copy.beta}</h2>
            <p className="mt-5 max-w-xl text-sm leading-7 text-zinc-300">
              {copy.betaDescription}
            </p>
          </div>
          <div className="border-t border-white/25 pt-8 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
            <WaitlistForm compact locale={locale} />
          </div>
        </div>
      </section>
    </div>
  );
}

export default function ArtistEntryPage() {
  return <ArtistEntryPageView locale="zh" />;
}
