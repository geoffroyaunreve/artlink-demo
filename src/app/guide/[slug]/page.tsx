import Link from "@/components/NavigationLink";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { localizeHref, type Locale } from "@/i18n/config";
import { getGuideEntry, listGuideSlugs } from "@/lib/guideContent";

type ArticlePageProps = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return listGuideSlugs().map((slug) => ({ slug }));
}

export function getGuideArticleMetadata(slug: string, locale: Locale) {
  const article = getGuideEntry(slug)?.[locale];
  return article ? { title: `${article.title} | Residency Lab`, description: article.summary } : {};
}

export function GuideArticleView({ slug, locale }: { slug: string; locale: Locale }) {
  const article = getGuideEntry(slug)?.[locale];
  if (!article) notFound();

  return (
    <article>
      <header className="bg-[var(--color-paper)]">
        <div className="editorial-band-inner">
          <Link href={localizeHref("/guide", locale)} className="text-arrow-action text-zinc-950" data-direction="back">
            <ArrowLeft className="size-4" aria-hidden="true" />
            {locale === "en" ? "Back to the residency guide" : "返回驻留指南"}
          </Link>
          <h1 className="mt-8 max-w-4xl text-4xl font-bold leading-[1.08] tracking-tight sm:text-6xl">{article.title}</h1>
          <p className="mt-5 max-w-3xl text-base leading-8 text-zinc-700">{article.summary}</p>
        </div>
      </header>
      <div className="border-t border-black/15 bg-white">
        <div className="editorial-band-inner">
          <div className="max-w-[68ch] space-y-6 text-base leading-8 text-zinc-800">
            {article.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            {article.checklist ? (
              <ul className="list-disc space-y-2 pl-6">
                {article.checklist.map((item) => <li key={item}>{item}</li>)}
              </ul>
            ) : null}
          </div>
        </div>
      </div>
    </article>
  );
}

export async function generateMetadata({ params }: ArticlePageProps) {
  return getGuideArticleMetadata((await params).slug, "zh");
}

export default async function GuideArticlePage({ params }: ArticlePageProps) {
  return <GuideArticleView slug={(await params).slug} locale="zh" />;
}
