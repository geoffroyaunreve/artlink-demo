import Link from "@/components/NavigationLink";
import { DevelopmentStatus } from "@/components/DevelopmentStatus";
import { ArrowRight, CheckCircle2 } from "lucide-react";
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
    description: "Explore the planned application tools and browse the live residency catalogue while personal matching is in development.",
    audience: "For artists preparing a residency application",
    audienceDescription: "Designed for art students, recent graduates, emerging artists and anyone approaching an international residency for the first time. The goal is not more links—it is a clearer decision about which opportunities deserve your time.",
    browse: "Browse residencies",
    materials: "Prepare materials",
    beta: "Matching preview",
    betaDescription: "Explore the sample workflow while account registration and portfolio analysis are being developed.",
    preview: "View matching example",
  } : {
    title: "中国青年艺术家的驻留申请助手",
    description: "浏览真实驻留目录，了解正在开发的个人匹配与申请辅助功能。",
    audience: "适合正在准备驻留申请的创作者",
    audienceDescription: "包括艺术学生、刚毕业创作者、青年艺术家和第一次申请海外驻留的人。重点不是收集更多链接，而是判断哪些驻留真正适合自己。",
    browse: "浏览驻留机会",
    materials: "准备申请材料",
    beta: "匹配功能预览",
    betaDescription: "账号注册与作品集分析仍在开发中，目前可以查看匹配流程示例。",
    preview: "查看匹配示例",
  };
  const displayBenefits = locale === "en" ? benefitsEn : benefits;
  return (
    <div>
      <section className="bg-[var(--color-charcoal)] text-white">
        <div className="editorial-band-inner">
          <h1 className="max-w-4xl text-5xl font-bold leading-[1.05] tracking-tight sm:text-6xl">
            {copy.title}
            <DevelopmentStatus locale={locale} dark className="ml-3" />
          </h1>
          <p className="mt-6 max-w-3xl text-base leading-8 text-zinc-300">
            {copy.description}
          </p>
        </div>
      </section>

      <section className="border-t border-black/15 bg-white">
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

      <section className="border-t border-black/15 bg-white">
        <div className="editorial-band-inner">
          <h2 className="text-4xl font-bold tracking-tight sm:text-5xl">{copy.audience}</h2>
          <p className="mt-5 max-w-3xl text-sm leading-7 text-zinc-700">
            {copy.audienceDescription}
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:gap-10">
            <Link href={localizeHref("/opportunities", locale)} className="text-arrow-action">{copy.browse}<ArrowRight className="size-4" /></Link>
            <Link href={localizeHref("/materials", locale)} className="text-arrow-action">{copy.materials}<ArrowRight className="size-4" /></Link>
          </div>
        </div>
      </section>

      <section className="border-t border-black/15 bg-white">
        <div className="editorial-band-inner grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <h2 className="text-4xl font-bold tracking-tight sm:text-5xl">{copy.beta}</h2>
            <p className="mt-5 max-w-xl text-sm leading-7 text-zinc-700">
              {copy.betaDescription}
            </p>
          </div>
          <div className="border-t border-black/25 pt-8 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
            <Link href={localizeHref("/matches", locale)} className="text-arrow-action">
              {copy.preview}<ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function ArtistEntryPage() {
  return <ArtistEntryPageView locale="zh" />;
}
