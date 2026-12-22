import type { Metadata } from "next";
import { NotificationsPageView } from "@/app/notifications/page";

export const metadata: Metadata = {
  title: "Notifications | Residency Lab",
  description: "Preview example deadline, materials and programme update notifications.",
};

export default function EnglishNotificationsPage() {
  return <NotificationsPageView locale="en" />;
}
