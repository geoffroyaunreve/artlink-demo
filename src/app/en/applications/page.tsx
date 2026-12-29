import type { Metadata } from "next";
import { ApplicationsPageView } from "@/app/applications/page";

export const metadata: Metadata = {
  title: "Applications | Residency Lab",
  description: "Check residency requirements, register materials and track preparation progress.",
};

export default function EnglishApplicationsPage() {
  return <ApplicationsPageView locale="en" />;
}
