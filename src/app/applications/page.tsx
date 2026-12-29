import { ArrowDown, ArrowRight } from "lucide-react";
import { ApplicationExamples } from "@/components/ApplicationExamples";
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
              {en ? "Check the list against the official call. Add missing materials or checks, then tick items or register files to track your progress."
                : "清单根据项目介绍和常见材料生成。对照官方要求，补充遗漏的材料或核对事项，再逐项勾选或登记文件。"}
            </p>
          </div>
          <div className="flex flex-wrap gap-x-7 gap-y-3">
            <a href="#examples" className="text-arrow-action">{en ? "See examples" : "查看示例"}<ArrowDown /></a>
            <Link href={localizeHref("/materials", locale)} className="text-arrow-action">
              {en ? "My materials" : "我的材料"}<ArrowRight />
            </Link>
          </div>
        </div>
      </section>
      <ApplicationWorkspace locale={locale} view="applications" />
      <ApplicationExamples locale={locale} />
    </>
  );
}

export default function ApplicationsPage() {
  return <ApplicationsPageView locale="zh" />;
}
