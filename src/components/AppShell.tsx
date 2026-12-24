"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { CSSProperties, MouseEvent, ReactNode } from "react";
import { UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import {
  getAlternateLocale,
  getLanguageLabel,
  getLocaleFromPath,
  localizeHref,
  stripLocaleFromPath,
  type Locale,
} from "@/i18n/config";
import { cn } from "@/lib/utils";
import { DevelopmentStatus } from "@/components/DevelopmentStatus";

type NavItem = {
  label: Record<Locale, string>;
  href: string;
  inDevelopment?: boolean;
};

const topNav: NavItem[] = [
  { label: { zh: "驻留机会", en: "Residencies" }, href: "/opportunities" },
  { label: { zh: "我的匹配", en: "My Matches" }, href: "/matches", inDevelopment: true },
  { label: { zh: "申请清单", en: "Applications" }, href: "/applications", inDevelopment: true },
];

const extraNav: NavItem[] = [
  { label: { zh: "材料助手", en: "Application Materials" }, href: "/materials", inDevelopment: true },
  { label: { zh: "驻留指南", en: "Residency Guide" }, href: "/guide" },
  { label: { zh: "关于 Residency Lab", en: "About Residency Lab" }, href: "/about" },
];

const menuNav: NavItem[] = [
  { label: { zh: "首页", en: "Home" }, href: "/" },
  ...topNav,
  ...extraNav,
];

const profileNav: NavItem = { label: { zh: "个人主页", en: "Profile" }, href: "/profile", inDevelopment: true };

function isActive(pathname: string, href: string) {
  if (href === "/") {
    return pathname === href;
  }

  return pathname.startsWith(href.replace("/#", "/"));
}

function getShellTheme(pathname: string) {
  if (pathname === "/") {
    return { background: "#02060d", dark: true };
  }

  if (pathname.startsWith("/opportunities")) {
    return { background: "var(--color-paper)", dark: false };
  }

  if (pathname.startsWith("/applications") || pathname.startsWith("/notifications")) {
    return { background: "var(--color-mist)", dark: false };
  }

  if (pathname.startsWith("/matches") || pathname.startsWith("/profile")) {
    return { background: "var(--color-clay)", dark: false };
  }

  if (pathname.startsWith("/materials")) {
    return { background: "var(--color-sage)", dark: false };
  }

  if (pathname.startsWith("/about")) {
    return { background: "var(--color-sage)", dark: false };
  }

  if (pathname.startsWith("/guide")) {
    return { background: "var(--color-paper)", dark: false };
  }

  if (pathname.startsWith("/artist-entry")) {
    return { background: "var(--color-charcoal)", dark: true };
  }

  return { background: "#ffffff", dark: false };
}

function isEditorialPath(pathname: string) {
  return [
    "/",
    "/opportunities",
    "/applications",
    "/matches",
    "/materials",
    "/guide",
    "/notifications",
    "/profile",
    "/artist-entry",
    "/about",
  ].some((route) => route === "/" ? pathname === route : pathname.startsWith(route));
}

function Logo({ dark, locale }: { dark: boolean; locale: Locale }) {
  return (
    <Link
      href={localizeHref("/", locale)}
      className="flex min-w-0 items-center gap-2.5"
      aria-label={locale === "en" ? "Residency Lab home" : "Residency Lab 首页"}
    >
      <span
        className={cn(
          "size-5 shrink-0 rounded-full sm:size-7",
          dark ? "bg-[var(--color-paper)]" : "bg-[var(--color-ink)]",
        )}
        aria-hidden="true"
      />
      <span className="truncate text-[1.5rem] font-bold leading-none tracking-[-0.035em] sm:text-[1.875rem]">
        Residency Lab
      </span>
    </Link>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const locale = getLocaleFromPath(pathname);
  const normalizedPathname = stripLocaleFromPath(pathname);
  const alternateLocale = getAlternateLocale(locale);
  const [menuOpen, setMenuOpen] = useState(false);
  const isEditorialRoute = isEditorialPath(normalizedPathname);
  const shellTheme = getShellTheme(normalizedPathname);
  const languageNav: NavItem = {
    label: { zh: "Switch to English", en: "切换至中文" },
    href: localizeHref(normalizedPathname, alternateLocale),
  };
  const alternateLanguage = alternateLocale === "en" ? "en" : "zh-CN";

  function switchLanguage(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    const targetPath = localizeHref(window.location.pathname, alternateLocale);
    window.location.assign(`${targetPath}${window.location.search}${window.location.hash}`);
  }

  useEffect(() => {
    document.documentElement.lang = locale === "en" ? "en" : "zh-CN";
  }, [locale]);

  return (
    <div className="min-h-screen bg-white text-[var(--color-ink)]">
      <div>
        <header
          className={cn(
            "sticky top-0 z-30 border-b transition-colors duration-200",
            shellTheme.dark
              ? "border-white/20 text-[var(--color-paper)]"
              : "border-black/20 text-[var(--color-ink)]",
          )}
          style={{ backgroundColor: shellTheme.background }}
          data-shell-background={shellTheme.background}
          data-shell-tone={shellTheme.dark ? "dark" : "light"}
        >
          <div className="relative flex min-h-[72px] items-center gap-2 px-4 sm:gap-4 sm:px-6 xl:px-8">
            <Logo dark={shellTheme.dark} locale={locale} />

            <nav className="absolute left-[calc(25%+7.75rem)] top-1/2 hidden -translate-x-1/4 -translate-y-1/2 items-center gap-10 text-lg font-semibold lg:flex xl:left-[calc(25%+8rem)]" aria-label={locale === "en" ? "Main navigation" : "主导航"}>
              {topNav.map((item) => (
                <Link
                  key={item.href}
                  href={localizeHref(item.href, locale)}
                  className={cn(
                    "relative border-b py-2 transition",
                    isActive(normalizedPathname, item.href)
                      ? shellTheme.dark
                        ? "border-[var(--color-paper)] text-[var(--color-paper)]"
                        : "border-[var(--color-ink)] text-[var(--color-ink)]"
                      : shellTheme.dark
                        ? "border-transparent text-white/65 hover:border-white/50 hover:text-[var(--color-paper)]"
                        : "border-transparent text-black/55 hover:border-black/40 hover:text-[var(--color-ink)]",
                  )}
                >
                  {item.label[locale]}
                  {item.inDevelopment ? (
                    <DevelopmentStatus locale={locale} dark={shellTheme.dark} className="absolute -top-2 left-0 text-[10px] leading-3" />
                  ) : null}
                </Link>
              ))}
            </nav>

            <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
              <Link
                href={languageNav.href}
                onClick={switchLanguage}
                className={cn(
                  "hidden h-12 min-w-10 items-center justify-center px-1 text-sm font-bold transition-opacity hover:opacity-60 sm:inline-flex",
                  shellTheme.dark ? "text-[var(--color-paper)]" : "text-[var(--color-ink)]",
                )}
                hrefLang={alternateLanguage}
                lang={alternateLanguage}
                aria-label={languageNav.label[locale]}
              >
                {getLanguageLabel(locale)}
              </Link>
              <Link
                href={localizeHref(profileNav.href, locale)}
                className={cn(
                  "hidden size-12 items-center justify-center transition-opacity hover:opacity-60 sm:flex",
                  shellTheme.dark
                    ? "text-[var(--color-paper)]"
                    : "text-[var(--color-ink)]",
                )}
                aria-label={profileNav.label[locale]}
                title={profileNav.label[locale]}
              >
                <UserRound className="size-6 stroke-[1.75]" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                className={cn(
                  "group inline-flex size-12 items-center justify-center rounded-full border border-transparent transition",
                  shellTheme.dark
                    ? "text-[var(--color-paper)] hover:border-white/20 hover:bg-white/10"
                    : "text-[var(--color-ink)] hover:border-black/15 hover:bg-black/5",
                )}
                aria-expanded={menuOpen}
                aria-label={
                  locale === "en"
                    ? menuOpen ? "Close navigation menu" : "Open navigation menu"
                    : menuOpen ? "收起导航菜单" : "展开更多导航"
                }
              >
                <span className="relative flex size-7 items-center justify-center" aria-hidden="true">
                  <span
                    className={cn(
                      "absolute h-0.5 w-7 rounded-full bg-current transition-transform duration-300 ease-out",
                      menuOpen ? "translate-y-0 rotate-45" : "-translate-y-2 rotate-0",
                    )}
                  />
                  <span
                    className={cn(
                      "absolute h-0.5 w-7 rounded-full bg-current transition-all duration-200 ease-out",
                      menuOpen ? "scale-x-0 opacity-0" : "scale-x-100 opacity-100",
                    )}
                  />
                  <span
                    className={cn(
                      "absolute h-0.5 w-7 rounded-full bg-current transition-transform duration-300 ease-out",
                      menuOpen ? "translate-y-0 -rotate-45" : "translate-y-2 rotate-0",
                    )}
                  />
                </span>
              </button>
            </div>
          </div>

          <div
            data-menu-panel="true"
            className={cn(
              "absolute left-0 right-0 top-full border-b px-4 transition-all duration-300 ease-out sm:px-6 xl:px-8",
              shellTheme.dark ? "border-white/20" : "border-black/15",
              menuOpen
                ? "pointer-events-auto max-h-[min(80dvh,calc(100dvh-73px))] translate-y-0 overflow-x-hidden overflow-y-auto opacity-100"
                : "pointer-events-none max-h-0 -translate-y-3 overflow-hidden opacity-0",
            )}
            style={{
              backgroundColor: shellTheme.background,
            }}
            aria-hidden={!menuOpen}
          >
            <div className="relative py-5">
              <div className="flex w-full flex-col">
                {[...menuNav, profileNav, languageNav].map((item, index) => {
                  const switchesLanguage = item === languageNav;
                  const active = !switchesLanguage && isActive(normalizedPathname, item.href);

                  return (
                    <Link
                      key={item.href}
                      href={switchesLanguage ? item.href : localizeHref(item.href, locale)}
                      hrefLang={switchesLanguage ? alternateLanguage : undefined}
                      lang={switchesLanguage ? alternateLanguage : undefined}
                      onClick={switchesLanguage ? switchLanguage : () => setMenuOpen(false)}
                      tabIndex={menuOpen ? 0 : -1}
                      className={cn(
                        "group/menu-item flex min-h-12 w-full items-center gap-3 border-b border-current/10 py-1 text-lg font-medium leading-none transition last:border-b-0 sm:text-xl",
                        (item === profileNav || switchesLanguage) && "sm:hidden",
                        topNav.some((topItem) => topItem.href === item.href) ? "lg:hidden" : "",
                        menuOpen ? "menu-panel-item" : "opacity-0",
                        active
                          ? shellTheme.dark
                            ? "text-[var(--color-paper)]"
                            : "text-[var(--color-ink)]"
                          : shellTheme.dark
                            ? "text-white/65 hover:text-[var(--color-paper)] focus-visible:text-[var(--color-paper)]"
                            : "text-black/55 hover:text-[var(--color-ink)] focus-visible:text-[var(--color-ink)]",
                      )}
                      style={{ "--menu-index": index } as CSSProperties}
                    >
                      <span
                        className="relative flex size-[1.375rem] shrink-0 items-center justify-center opacity-0 transition-opacity duration-150 group-hover/menu-item:opacity-100 group-focus-visible/menu-item:opacity-100 sm:size-6"
                        aria-hidden="true"
                      >
                        <span className="absolute h-[1em] w-[1.1547em] bg-current [clip-path:polygon(50%_0,100%_100%,0_100%)]" />
                      </span>
                      <span className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                        {item.label[locale]}
                        {item.inDevelopment ? <DevelopmentStatus locale={locale} dark={shellTheme.dark} /> : null}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </header>

        <main className={isEditorialRoute ? "" : "px-4 py-8 sm:px-6 xl:px-8"}>
          {children}
        </main>
      </div>
    </div>
  );
}
