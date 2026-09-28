import { AboutPageContent } from "@/components/AboutPageContent";
import { getDefaultAboutContent } from "@/data/aboutContent";
import type { Locale } from "@/i18n/config";

export const metadata = {
  title: "关于 Residency Lab | 艺术驻留申请助手",
  description: "了解 Residency Lab 的项目理念、订阅服务和正在开发中的驻留申请工具。",
};

export function AboutPageView({ locale }: { locale: Locale }) {
  return (
    <AboutPageContent
      initialContent={getDefaultAboutContent(locale)}
      contentEndpoint={process.env.NEXT_PUBLIC_ABOUT_CONTENT_API_URL}
      locale={locale}
    />
  );
}

export default function AboutPage() {
  return <AboutPageView locale="zh" />;
}
