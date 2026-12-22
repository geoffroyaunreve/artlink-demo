import type { Metadata } from "next";
import { MatchesPageView } from "@/app/matches/page";

export const metadata: Metadata = {
  title: "My Matches | Residency Lab",
  description: "Explore illustrative residency recommendations while personal matching is in development.",
};

export default function EnglishMatchesPage() {
  return <MatchesPageView locale="en" />;
}
