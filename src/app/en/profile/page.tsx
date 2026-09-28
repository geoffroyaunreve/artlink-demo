import type { Metadata } from "next";
import { ProfilePageView } from "@/app/profile/page";

export const metadata: Metadata = {
  title: "My Residency Profile | Residency Lab",
  description: "Review your residency profile, application progress, reminders and saved opportunities.",
};

export default function EnglishProfilePage() {
  return <ProfilePageView locale="en" />;
}
