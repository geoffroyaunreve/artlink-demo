import type { Metadata } from "next";
import { ArtistEntryPageView } from "@/app/artist-entry/page";

export const metadata: Metadata = {
  title: "Start Matching | Residency Lab",
  description: "Explore a preview of planned residency matching and application tools.",
};

export default function EnglishArtistEntryPage() {
  return <ArtistEntryPageView locale="en" />;
}
