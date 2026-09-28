import type { Metadata } from "next";
import { MatchesPageView } from "@/app/matches/page";

export const metadata: Metadata = {
  title: "My Matches | Residency Lab",
  description: "Review artist residency matches based on your practice, career stage, budget, language and application readiness.",
};

export default function EnglishMatchesPage() {
  return <MatchesPageView locale="en" />;
}
