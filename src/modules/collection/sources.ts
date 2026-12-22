import type { CollectionSource } from "@/modules/collection/schemas";

export const collectionSources = {
  on_the_move_rss: { url: "https://on-the-move.org/feed", name: "On the Move", prefix: "otm" },
  on_the_move_directory: { url: "https://on-the-move.org/news", name: "On the Move", prefix: "otm" },
  artist_communities: { url: "https://artistcommunities.org/directory/open-calls", name: "Artist Communities Alliance", prefix: "aca" },
  transartists: { url: "https://www.transartists.org/en/transartists-calls", name: "TransArtists", prefix: "ta" },
  nyfa: { url: "https://www.nyfa.org/opportunities/", name: "NYFA", prefix: "nyfa" },
  artist_communities_ongoing: { url: "https://artistcommunities.org/directory/ongoing-open-calls", name: "Artist Communities Alliance", prefix: "aca" },
  res_artis: { url: "https://resartis.org/open-calls/", name: "Res Artis", prefix: "resartis" },
  artconnect: { url: "https://www.artconnect.com/opportunities/residencies", name: "ArtConnect", prefix: "artconnect" },
  artrabbit: { url: "https://www.artrabbit.com/artist-opportunities", name: "ArtRabbit", prefix: "artrabbit" },
  artquest: { url: "https://artquest.org.uk/opportunities/", name: "Artquest", prefix: "artquest" },
  air_j: { url: "https://air-j.info/en/program/", name: "AIR_J", prefix: "airj" },
  china_residencies: { url: "https://www.chinaresidencies.org/residencies/", name: "China Residencies", prefix: "chinaresidencies" },
  creative_west: { url: "https://opportunities.wearecreativewest.org/search?sort=deadline_asc&opportunity_type=RESIDENCY", name: "Creative West / CaFÉ", prefix: "creativewest" },
  residency_unlimited: { url: "https://residencyunlimited.org/open-calls/", name: "Residency Unlimited", prefix: "ru" },
  e_flux: { url: "https://www.e-flux.com/announcements", name: "e-flux", prefix: "eflux" },
  culture360: { url: "https://culture360.asef.org/opportunities/?category=Residencies&only_active=on", name: "ASEF culture360", prefix: "culture360" },
  banff_centre: { url: "https://www.banffcentre.ca/visual-arts", name: "Banff Centre", prefix: "banff" },
  hiap: { url: "https://www.hiap.fi/open-calls/", name: "HIAP", prefix: "hiap" },
  tokas: { url: "https://www.tokyoartsandspace.jp/en/application/index.html", name: "Tokyo Arts and Space", prefix: "tokas" },
  kyoto_art_center: { url: "https://www.kac.or.jp/en/open_call/", name: "Kyoto Art Center", prefix: "kac" },
  artistcalls: { url: "https://www.artistcalls.com/opencalls", name: "Artistcalls", prefix: "artistcalls" },
} satisfies Record<CollectionSource, { url: string; name: string; prefix: string }>;

const detailPaths: Record<CollectionSource, RegExp> = {
  on_the_move_rss: /^\/news\/[a-z0-9-]+\/?$/u,
  on_the_move_directory: /^\/news\/[a-z0-9-]+\/?$/u,
  artist_communities: /^\/directory\/open-calls\/[a-z0-9-]+\/?$/u,
  transartists: /^\/en\/news\/[a-z0-9-]+\/?$/u,
  nyfa: /^\/opportunities\/opportunity-info\/?$/u,
  artist_communities_ongoing: /^\/directory\/open-calls\/[a-z0-9-]+\/?$/u,
  res_artis: /^\/open-call\/(?:[a-z0-9_-]|%[0-9a-f]{2})+\/?$/iu,
  artconnect: /^\/opportunity\/[A-Za-z0-9_-]+\/?$/u,
  artrabbit: /^\/artist-opportunities\/\d{4}\/[a-z]+\/[a-z0-9-]+\/?$/u,
  artquest: /^\/opportunity\/[a-z0-9-]+\/?$/u,
  air_j: /^\/en\/program\/(?:[a-z0-9-]|%[0-9a-f]{2})+\/?$/iu,
  china_residencies: /^\/residencies\/[a-z0-9-]+\/?$/u,
  creative_west: /^\/opportunity\/[1-9]\d*\/[A-Z][A-Z0-9_]+\/?$/u,
  residency_unlimited: /^\/programs\/[a-z0-9-]+\/?$/u,
  e_flux: /^\/announcements\/[1-9]\d*\/[a-z0-9-]+\/?$/u,
  culture360: /^\/opportunities\/[a-z0-9-]+\/?$/u,
  banff_centre: /^\/node\/[1-9]\d*\/?$/u,
  hiap: /^\/open-call\/[a-z0-9-]+\/?$/u,
  tokas: /^\/en\/archive\/application\/20\d{2}\/\d{8}-\d+\.html$/u,
  kyoto_art_center: /^\/en\/news\/\d{6,8}\/?$/u,
  // Artistcalls currently offers outbound links only; no confirmed stable detail URL.
  artistcalls: /(?!)/u,
};
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/u;

export function canonicalCollectionUrl(source: CollectionSource, value: string) {
  const base = new URL(collectionSources[source].url);
  const url = new URL(value, base);
  if (url.origin !== base.origin || url.username || url.password || !detailPaths[source].test(url.pathname)) {
    throw new Error("Unexpected collection detail URL");
  }
  if (source === "nyfa") {
    const id = url.searchParams.get("id")?.toLowerCase();
    if (!id || !uuid.test(id) || url.searchParams.getAll("id").length !== 1) throw new Error("Expected a NYFA opportunity id");
    return `${base.origin}/opportunities/opportunity-info/?id=${id}`;
  }
  const path = url.pathname.replace(/\/$/u, "");
  if (["air_j", "res_artis"].includes(source) && /[\/\\\u0000-\u001f]/u.test(decodeURIComponent(path.split("/").at(-1)!))) {
    throw new Error("Encoded path separator or control character rejected");
  }
  const suffix = ["res_artis", "artquest", "air_j", "residency_unlimited", "culture360", "hiap", "kyoto_art_center"].includes(source) ? "/" : "";
  return `${url.origin}${path.replace(/%[0-9a-f]{2}/giu, (match) => match.toUpperCase())}${suffix}`;
}

export function collectionSourceForUrl(value: string): CollectionSource {
  for (const source of Object.keys(collectionSources) as CollectionSource[]) {
    try { canonicalCollectionUrl(source, value); return source; } catch { /* Try the next registered host. */ }
  }
  throw new Error("Unregistered collection source");
}

export function assertSourcePage(source: CollectionSource, value: string) {
  const url = new URL(value);
  const index = new URL(collectionSources[source].url);
  if (url.origin !== index.origin || url.username || url.password || url.hash) throw new Error("Unexpected source host");
  if (source === "creative_west" && url.pathname === index.pathname) {
    const allowed = ["sort", "opportunity_type", "page", "__clerk_synced"];
    if ([...url.searchParams.keys()].some((key) => !allowed.includes(key) || url.searchParams.getAll(key).length !== 1)
      || url.searchParams.get("sort") !== "deadline_asc" || url.searchParams.get("opportunity_type") !== "RESIDENCY"
      || (url.searchParams.has("page") && !/^[1-9]\d*$/u.test(url.searchParams.get("page")!))
      || (url.searchParams.has("__clerk_synced") && url.searchParams.get("__clerk_synced") !== "true")) {
      throw new Error("Expected the Creative West public residency filter");
    }
    return;
  }
  if (source === "culture360" && url.pathname === index.pathname) {
    if ([...url.searchParams.keys()].some((key) => !["category", "only_active", "page"].includes(key) || url.searchParams.getAll(key).length !== 1)
      || url.searchParams.get("category") !== "Residencies" || url.searchParams.get("only_active") !== "on"
      || (url.searchParams.has("page") && !/^[1-9]\d*$/u.test(url.searchParams.get("page")!))) {
      throw new Error("Expected culture360 active residency filters");
    }
    return;
  }
  const query = source === "nyfa" ? /^\?_page=\d+$/u : source === "artquest" ? /^\?pg=\d+$/u : /^\?page=\d+$/u;
  if (url.pathname === index.pathname && (!url.search || query.test(url.search))) return;
  if (source === "air_j" && /^\/en\/program\/page\/[1-9]\d*\/$/u.test(url.pathname) && !url.search) return;
  if (source === "creative_west" && url.searchParams.size === 1 && url.searchParams.get("__clerk_synced") === "true") {
    url.searchParams.delete("__clerk_synced");
    if (canonicalCollectionUrl(source, url.href) === url.href) return;
  }
  if (canonicalCollectionUrl(source, value) !== value) throw new Error("Expected a canonical source URL");
}

export function sourceNextPage(source: CollectionSource, href: string | undefined, current: string) {
  if (!href) return null;
  const next = new URL(href, current);
  const index = new URL(collectionSources[source].url);
  if (next.pathname !== index.pathname && !(source === "air_j" && /^\/en\/program\/page\/[1-9]\d*\/$/u.test(next.pathname))) {
    throw new Error("Unexpected source pagination path");
  }
  assertSourcePage(source, next.href);
  return next.href;
}
