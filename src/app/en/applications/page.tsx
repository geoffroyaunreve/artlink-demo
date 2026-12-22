import type { Metadata } from "next";
import { ApplicationsPageView } from "@/app/applications/page";

export const metadata: Metadata = {
  title: "Applications | Residency Lab",
  description: "Preview illustrative application and materials tracking records.",
};

export default function EnglishApplicationsPage() {
  return <ApplicationsPageView locale="en" />;
}
