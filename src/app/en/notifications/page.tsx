import type { Metadata } from "next";
import { NotificationsPageView } from "@/app/notifications/page";

export const metadata: Metadata = {
  title: "Notifications | Residency Lab",
  description: "Keep residency deadlines, material tasks, application progress and programme updates visible.",
};

export default function EnglishNotificationsPage() {
  return <NotificationsPageView locale="en" />;
}
