import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { parseArticle, parseDirectory, parseRss } from "@/modules/collection/onTheMove";
import { sourceCandidate, parseAcaArticle, parseAcaDirectory, parseNyfaArticle, parseNyfaDirectory,
  parseTransArtistsArticle, parseTransArtistsDirectory } from "@/modules/collection/directories";
import { createSourceReader } from "@/modules/collection/reader";
import { collectionSources } from "@/modules/collection/sources";
import { parseAirJArticle, parseAirJDirectory, parseChinaArticle, parseChinaDirectory,
  parseResArtisArticle, parseResArtisDirectory } from "@/modules/collection/networks";
import { parseArtConnectArticle, parseArtConnectDirectory, parseArtquestArticle, parseArtquestDirectory,
  parseArtRabbitArticle, parseArtRabbitDirectory } from "@/modules/collection/artsDirectories";
import { parseCreativeWestArticle, parseCreativeWestDirectory, parseRuArticle, parseRuDirectory } from "@/modules/collection/platforms";
import { parseEfluxArticle, parseEfluxDirectory, parseCulture360Article, parseCulture360Directory } from "@/modules/collection/announcements";
import { finishCollectionRun, recordCollectionItem, startCollectionRun } from "@/modules/collection/repository";
import type { CollectionItem, CollectionSource, SourceEntry } from "@/modules/collection/schemas";

const adapters = {
  on_the_move_rss: { directory: parseDirectory, article: parseArticle },
  on_the_move_directory: { directory: parseDirectory, article: parseArticle },
  artist_communities: { directory: parseAcaDirectory, article: parseAcaArticle },
  artist_communities_ongoing: { directory: parseAcaDirectory, article: parseAcaArticle },
  transartists: { directory: parseTransArtistsDirectory, article: parseTransArtistsArticle },
  nyfa: { directory: parseNyfaDirectory, article: parseNyfaArticle },
  res_artis: { directory: parseResArtisDirectory, article: parseResArtisArticle },
  artconnect: { directory: parseArtConnectDirectory, article: parseArtConnectArticle },
  artrabbit: { directory: parseArtRabbitDirectory, article: parseArtRabbitArticle },
  artquest: { directory: parseArtquestDirectory, article: parseArtquestArticle },
  air_j: { directory: parseAirJDirectory, article: parseAirJArticle },
  china_residencies: { directory: parseChinaDirectory, article: parseChinaArticle },
  creative_west: { directory: parseCreativeWestDirectory, article: parseCreativeWestArticle },
  residency_unlimited: { directory: parseRuDirectory, article: parseRuArticle },
  e_flux: { directory: parseEfluxDirectory, article: parseEfluxArticle },
  culture360: { directory: parseCulture360Directory, article: parseCulture360Article },
} satisfies Record<CollectionSource, { directory: (html: string, url: string) => { entries: SourceEntry[]; nextPage: string | null; warning?: string };
  article: (html: string, entry: SourceEntry) => CollectionItem }>;

export async function collectSource(
  source: CollectionSource,
  options: { client?: SupabaseClient<Database>; readPage?: (url: string) => Promise<string> } = {},
) {
  const runId = options.client ? await startCollectionRun(options.client, source) : null;
  const reader = options.readPage ? null : createSourceReader(source);
  const readPage = options.readPage ?? reader!.read;
  const { directory, article }: { directory: (html: string, url: string) => { entries: SourceEntry[]; nextPage: string | null; warning?: string };
    article: (html: string, entry: SourceEntry) => CollectionItem } = adapters[source];
  const result = { source, discovered: 0, residencies: 0, profiles: 0, listingOnly: 0, changed: 0, errors: [] as string[], items: [] as CollectionItem[] };

  try {
    const entries: SourceEntry[] = [];
    if (source === "on_the_move_rss") {
      entries.push(...parseRss(await readPage(collectionSources[source].url)));
    } else {
      let url: string | null = collectionSources[source].url;
      const visited = new Set<string>();
      // The TA archive includes 53 pages of historical calls. This connector
      // deliberately starts with its three latest pages, not a full-site crawl.
      const pageLimit = source === "transartists" ? 3 : 20;
      while (url) {
        if (visited.has(url) || visited.size >= pageLimit) {
          result.errors.push(`Directory coverage is partial: pagination loop or ${pageLimit}-page limit reached`);
          break;
        }
        visited.add(url);
        try {
          const page = directory(await readPage(url), url);
          entries.push(...page.entries);
          if ("warning" in page && page.warning) result.errors.push(page.warning);
          url = page.nextPage;
        } catch (error) {
          result.errors.push(error instanceof Error ? error.message : "Directory read failed");
          break;
        }
      }
    }

    const unique = [...new Map(entries.map((entry) => [entry.sourceUrl, entry])).values()];
    result.discovered = unique.length;
    const saveListingEvidence = async (entry: SourceEntry) => {
      if (!entry.discoveryUrl || !/\bresiden(?:cy|cies|ce)\b/iu.test(entry.title)
        || result.items.some((item) => item.sourceUrl === entry.sourceUrl)) return;
      const item = sourceCandidate(entry, { reviewFlags: ["source_detail_unavailable"] });
      result.items.push(item);
      result.residencies += 1;
      result.listingOnly += 1;
      if (options.client && await recordCollectionItem(options.client, source, item)) result.changed += 1;
    };
    let consecutiveFailures = 0;
    // Sequential, bounded source reads; no arbitrary official links are fetched.
    for (const entry of unique) {
      let parsed = false;
      try {
        const item = article(await readPage(entry.sourceUrl), entry);
        parsed = true;
        consecutiveFailures = 0;
        const isResidency = item.sourceCategories.includes("Residencies")
          || /\bresiden(?:cy|cies)\b|\bartists?[\s-]+in[\s-]+residence\b/iu.test(item.title)
          || (source === "transartists" && /\bresiden(?:cy|cies)\b/iu.test(item.bodyText));
        const announcedCall = source === "e_flux" && /\bresiden(?:cy|cies|ce)\b/iu.test(item.bodyText)
          && /\bopen call\b|\bcall for (?:applications|proposals)\b|\bapplication deadline\b/iu.test(item.bodyText);
        if (!isResidency && !announcedCall && item.kind !== "program_profile") continue;
        result.residencies += 1;
        if (item.kind === "program_profile") result.profiles += 1;
        result.items.push(item);
        if (options.client && await recordCollectionItem(options.client, source, item)) result.changed += 1;
      } catch (error) {
        const status = error instanceof Error ? error.message.match(/HTTP (\d{3})\b/u)?.[1] : undefined;
        result.errors.push(`Unable to parse or save ${entry.sourceUrl}${status ? ` (HTTP ${status})` : ""}`);
        if (!parsed) await saveListingEvidence(entry);
        consecutiveFailures += 1;
        if (status === "401" || status === "429") {
          result.errors.push("Source denied access; remaining details were not requested");
          break;
        }
        if (consecutiveFailures >= 3) {
          result.errors.push("Stopped after three consecutive detail failures; coverage is partial");
          break;
        }
      }
    }
    // When details are blocked, preserve the already-public list evidence for
    // remaining residency entries. These explicitly incomplete items cannot publish.
    if (result.errors.length) for (const entry of unique) await saveListingEvidence(entry);
  } catch (error) {
    result.errors.push(error instanceof Error ? error.message : "Collection failed");
  } finally {
    await reader?.close();
  }

  if (options.client && runId) await finishCollectionRun(options.client, runId, result);
  return result;
}
