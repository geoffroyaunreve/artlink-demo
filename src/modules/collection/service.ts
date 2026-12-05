import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { collectionSources, fetchSourcePage, parseArticle, parseDirectory, parseRss } from "@/modules/collection/onTheMove";
import { finishCollectionRun, recordCollectionItem, startCollectionRun } from "@/modules/collection/repository";
import type { CollectionItem, CollectionSource, SourceEntry } from "@/modules/collection/schemas";

export async function collectSource(
  source: CollectionSource,
  options: { client?: SupabaseClient<Database>; readPage?: (url: string) => Promise<string> } = {},
) {
  const readPage = options.readPage ?? fetchSourcePage;
  const runId = options.client ? await startCollectionRun(options.client, source) : null;
  const result = { source, discovered: 0, residencies: 0, changed: 0, errors: [] as string[], items: [] as CollectionItem[] };

  try {
    const entries: SourceEntry[] = [];
    if (source === "on_the_move_rss") {
      entries.push(...parseRss(await readPage(collectionSources[source])));
    } else {
      let url: string | null = collectionSources[source];
      const visited = new Set<string>();
      while (url) {
        if (visited.has(url) || visited.size >= 20) throw new Error("Directory pagination loop or page limit reached");
        visited.add(url);
        const page = parseDirectory(await readPage(url), url);
        entries.push(...page.entries);
        url = page.nextPage;
      }
    }

    const unique = [...new Map(entries.map((entry) => [entry.sourceUrl, entry])).values()];
    result.discovered = unique.length;
    // Low-frequency, sequential fetches. No browser automation or paid API.
    for (const entry of unique) {
      try {
        const item = parseArticle(await readPage(entry.sourceUrl), entry);
        const isResidency = item.sourceCategories.includes("Residencies")
          || /\bresiden(?:cy|cies)\b|\bartists?[\s-]+in[\s-]+residence\b/iu.test(item.title);
        if (!isResidency) continue;
        result.residencies += 1;
        result.items.push(item);
        if (options.client && await recordCollectionItem(options.client, source, item)) result.changed += 1;
      } catch {
        result.errors.push(`Unable to parse or save ${entry.sourceUrl}`);
      }
    }
  } catch (error) {
    result.errors.push(error instanceof Error ? error.message : "Collection failed");
  }

  if (options.client && runId) await finishCollectionRun(options.client, runId, result);
  return result;
}
