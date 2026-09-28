import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OpportunityDetailPageView } from "@/app/opportunities/[slug]/page";
import { getPublishedOpportunityBySlug } from "@/modules/opportunities/service";

export const dynamic = "force-dynamic";

type EnglishOpportunityDetailPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({
  params,
}: EnglishOpportunityDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const opportunity = await getPublishedOpportunityBySlug(slug, "en");

  return {
    title: opportunity
      ? `${opportunity.title} | Residency Lab`
      : "Residency details | Residency Lab",
    description: opportunity?.summary,
  };
}

export default async function EnglishOpportunityDetailPage({
  params,
}: EnglishOpportunityDetailPageProps) {
  const { slug } = await params;
  const opportunity = await getPublishedOpportunityBySlug(slug, "en");
  if (!opportunity) notFound();
  return <OpportunityDetailPageView opportunity={opportunity} locale="en" />;
}
