import { GuideArticleView, getGuideArticleMetadata } from "@/app/guide/[slug]/page";
import { listGuideSlugs } from "@/lib/guideContent";

type ArticlePageProps = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return listGuideSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: ArticlePageProps) {
  return getGuideArticleMetadata((await params).slug, "en");
}

export default async function EnglishGuideArticlePage({ params }: ArticlePageProps) {
  return <GuideArticleView slug={(await params).slug} locale="en" />;
}
