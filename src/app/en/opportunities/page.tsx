import type { Metadata } from "next";
import { OpportunitiesPageView } from "@/app/opportunities/page";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Artist Residencies | Residency Lab",
  description: "Search artist residencies by practice, cost, accommodation, language and eligibility.",
};

export default async function EnglishOpportunitiesPage() {
  return <OpportunitiesPageView locale="en" />;
}
