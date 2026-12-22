import type { Metadata } from "next";
import { HomePageView } from "@/app/page";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Residency Lab | Artist Residency Application Companion",
  description: "Discover artist residencies, browse open opportunities and review their sources, costs and application conditions.",
};

export default async function EnglishHomePage() {
  return <HomePageView locale="en" />;
}
