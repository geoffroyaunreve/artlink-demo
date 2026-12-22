import type { Metadata } from "next";
import { ProfilePageView } from "@/app/profile/page";

export const metadata: Metadata = {
  title: "My Residency Profile | Residency Lab",
  description: "Preview a sample residency profile, application progress and reminders.",
};

export default function EnglishProfilePage() {
  return <ProfilePageView locale="en" />;
}
