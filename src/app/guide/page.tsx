import Link from "@/components/NavigationLink";
import { ArrowRight } from "lucide-react";
import { localizeHref, type Locale } from "@/i18n/config";
import { getGuideEntry, listGuideSlugs } from "@/lib/guideContent";

export const metadata = {
  title: "驻留指南 | Residency Lab 驻留实验室",
  description: "阅读有关艺术驻留、费用预算与申请准备的文章和清单。",
};

export function GuidePageView({ locale }: { locale: Locale }) {
  const copy = locale === "en" ? {
    title: "Residency Guide",
    description: "Articles and checklists for finding, assessing and applying to artist residencies.",
    checklists: "Checklists",
    articles: "Articles",
  } : {
    title: "驻留指南",
    description: "关于如何筛选艺术驻留、核算费用和准备申请的文章与清单。",
    checklists: "清单",
    articles: "文章",
  };
  const entries = listGuideSlugs().map(getGuideEntry).filter((entry) => entry !== null);
  const sections = [
    { kind: "checklist", title: copy.checklists },
    { kind: "article", title: copy.articles },
  ] as const;

  return (
    <>
      <section className="bg-[var(--color-paper)]">
        <div className="editorial-band-inner">
          <h1 className="text-5xl font-bold leading-[1.05] tracking-tight sm:text-6xl">{copy.title}</h1>
          <p className="mt-6 max-w-3xl text-base leading-8 text-zinc-700">{copy.description}</p>
        </div>
      </section>
      <div className="border-t border-black/15 bg-white">
        <div className="editorial-band-inner space-y-12 lg:space-y-16">
          {sections.map(({ kind, title }) => (
            <section key={kind} aria-labelledby={`guide-${kind}`} className="max-w-4xl">
              <h2 id={`guide-${kind}`} className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2>
              <ul className="mt-5 divide-y divide-black/15 border-y border-black/15">
                {entries.filter((entry) => entry.kind === kind).map((entry) => (
                  <li key={entry.slug}>
                    <Link href={localizeHref(`/guide/${entry.slug}`, locale)} className="group flex items-center justify-between gap-5 py-5">
                      <div>
                        <h3 className="text-xl font-bold group-hover:underline group-hover:underline-offset-4 sm:text-2xl">{entry[locale].title}</h3>
                        <p className="mt-2 text-sm leading-7 text-zinc-700">{entry[locale].summary}</p>
                      </div>
                      <ArrowRight className="size-5 shrink-0" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}

export default function GuidePage() {
  return <GuidePageView locale="zh" />;
}
