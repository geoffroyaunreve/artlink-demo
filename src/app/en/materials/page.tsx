import type { Metadata } from "next";
import { MaterialsPageView } from "@/app/materials/page";

export const metadata: Metadata = {
  title: "Application Materials | Residency Lab",
  description: "Prepare a focused portfolio, artist statement, CV, project proposal, budget and references for residency applications.",
};

export default function EnglishMaterialsPage() {
  return <MaterialsPageView locale="en" />;
}
