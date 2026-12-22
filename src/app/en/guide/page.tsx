import type { Metadata } from "next";
import { GuidePageView } from "@/app/guide/page";

export const metadata: Metadata = {
  title: "Residency Guide | Residency Lab",
  description: "Read articles and checklists on artist residencies, costs and preparing an application.",
};

export default function EnglishGuidePage() {
  return <GuidePageView locale="en" />;
}
