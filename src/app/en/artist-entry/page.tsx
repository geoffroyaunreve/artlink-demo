import type { Metadata } from "next";
import { ArtistEntryPageView } from "@/app/artist-entry/page";

export const metadata: Metadata = {
  title: "Start Matching | Residency Lab",
  description: "Join private testing for residency matching, cost signals and application reminders.",
};

export default function EnglishArtistEntryPage() {
  return <ArtistEntryPageView locale="en" />;
}
