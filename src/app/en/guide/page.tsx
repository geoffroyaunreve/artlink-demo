import type { Metadata } from "next";
import { GuidePageView } from "@/app/guide/page";

export const metadata: Metadata = {
  title: "Artist Residency Guide | Residency Lab",
  description: "Understand artist residency formats, costs, eligibility and application materials before you apply.",
};

export default function EnglishGuidePage() {
  return <GuidePageView locale="en" />;
}
