import type { Metadata } from "next";
import { ApplicationsPageView } from "@/app/applications/page";

export const metadata: Metadata = {
  title: "Applications | Residency Lab",
  description: "Track residency materials, deadlines, submissions and outcomes in one application workflow.",
};

export default function EnglishApplicationsPage() {
  return <ApplicationsPageView locale="en" />;
}
