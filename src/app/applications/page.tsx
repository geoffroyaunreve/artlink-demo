import { ArrowRight } from "lucide-react";
import { ApplicationWorkspace } from "@/components/ApplicationWorkspace";
import Link from "@/components/NavigationLink";
import { localizeHref, type Locale } from "@/i18n/config";

export const metadata = {
  title: "申请清单 | Residency Lab 驻留实验室",
  description: "按项目核对申请要求，登记通用材料，跟踪准备进度。",
};

export function ApplicationsPageView({ locale }: { locale: Locale }) {
  const en = locale === "en";
  return (
    <>
      <section className="border-b border-black/25 bg-[var(--color-mist)]">
        <div className="editorial-band-inner flex flex-wrap items-end justify-between gap-6">
          <div>
            <h1 className="max-w-4xl text-5xl font-bold leading-[1.05] tracking-tight sm:text-6xl">
              {en ? "Applications" : "申请清单"}
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-black/75">
              {en ? "Open a category to register files or tick items. Automatically extracted requirements may be incomplete. Check the official call before submitting."
                : "展开类别，登记文件或直接勾选。清单结合项目介绍和常见材料生成，可能有遗漏。提交前请对照主办方的要求核实。"}
            </p>
          </div>
          <Link href={localizeHref("/materials", locale)} className="text-arrow-action">
            {en ? "My materials" : "我的材料"}<ArrowRight />
          </Link>
        </div>
      </section>
      <ApplicationWorkspace locale={locale} view="applications" />
    </>
  );
}

export default function ApplicationsPage() {
  return <ApplicationsPageView locale="zh" />;
}
