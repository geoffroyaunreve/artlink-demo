import type { Metadata } from "next";
import { AboutPageView } from "@/app/about/page";

export const metadata: Metadata = {
  title: "About Residency Lab",
  description: "Learn about Residency Lab, its developing subscription and the tools being built for artist residency applications.",
};

export default function EnglishAboutPage() {
  return <AboutPageView locale="en" />;
}
