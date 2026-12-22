import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/utils";

export function DevelopmentStatus({ locale, dark = false, className }: { locale: Locale; dark?: boolean; className?: string }) {
  return (
    <span className={cn("inline-block whitespace-nowrap align-middle text-xs font-medium leading-4 tracking-normal", dark ? "text-zinc-400" : "text-zinc-600", className)}>
      {locale === "en" ? "In development" : "正在开发"}
    </span>
  );
}
