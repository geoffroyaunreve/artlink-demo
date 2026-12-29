import type { Metadata } from "next";
import { MaterialsPageView } from "@/app/materials/page";

export const metadata: Metadata = {
  title: "My materials | Residency Lab",
  description: "Register and classify your materials, review linked applications and browse the preparation guide. Original files stay on your device.",
};

export default function EnglishMaterialsPage() {
  return <MaterialsPageView locale="en" />;
}
