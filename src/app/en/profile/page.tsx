import type { Metadata } from "next";
import { ProfilePageView } from "@/components/ProfilePageView";

export const metadata: Metadata = {
  title: "My profile | Residency Lab",
  description: "Manage your artist profile, saved residencies and application deadlines.",
};

export default function EnglishProfilePage() {
  return <ProfilePageView locale="en" />;
}
