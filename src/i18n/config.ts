export type Locale = "zh" | "en";

const EN_PREFIX = "/en";

export function getLocaleFromPath(pathname: string): Locale {
  return pathname === EN_PREFIX || pathname.startsWith(`${EN_PREFIX}/`)
    ? "en"
    : "zh";
}

export function stripLocaleFromPath(pathname: string) {
  if (pathname === EN_PREFIX) {
    return "/";
  }

  if (pathname.startsWith(`${EN_PREFIX}/`)) {
    return pathname.slice(EN_PREFIX.length) || "/";
  }

  return pathname || "/";
}

export function localizeHref(href: string, locale: Locale) {
  if (!href.startsWith("/") || href.startsWith("//")) {
    return href;
  }

  const [pathAndQuery, hash = ""] = href.split("#", 2);
  const [pathname, query = ""] = pathAndQuery.split("?", 2);
  const normalizedPath = stripLocaleFromPath(pathname || "/");
  const localizedPath = locale === "en"
    ? normalizedPath === "/"
      ? EN_PREFIX
      : `${EN_PREFIX}${normalizedPath}`
    : normalizedPath;

  return `${localizedPath}${query ? `?${query}` : ""}${hash ? `#${hash}` : ""}`;
}

export function getAlternateLocale(locale: Locale): Locale {
  return locale === "zh" ? "en" : "zh";
}

export function getLanguageLabel(locale: Locale) {
  return locale === "zh" ? "EN" : "中文";
}
