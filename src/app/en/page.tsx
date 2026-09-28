import type { Metadata } from "next";
import { HomePageView } from "@/app/page";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Residency Lab | Artist Residency Application Companion",
  description: "Discover credible artist residencies, compare true costs, prepare materials and manage applications in one place.",
};

export default async function EnglishHomePage() {
  return <HomePageView locale="en" />;
}
