import type { CollectionSource } from "@/modules/collection/schemas";
import { getConservativeCloseAt } from "@/modules/opportunities/mapper";
import type { CollectionObservation, ExistingCollectedOpportunity } from "@/modules/collection/prepare";

// Production entrypoints approved through migration 20261220093025.
// Artistcalls is a weekly access check only until its detail contract is verified.
export const scheduledProductionSources: readonly CollectionSource[] = [
  "on_the_move_rss", "on_the_move_directory", "artist_communities", "transartists", "nyfa",
  "artist_communities_ongoing", "res_artis", "artconnect", "artrabbit", "artquest", "air_j", "china_residencies",
  "creative_west", "residency_unlimited", "e_flux", "culture360",
  "banff_centre", "hiap", "tokas", "kyoto_art_center", "artistcalls",
];

const frequentSources: CollectionSource[] = ["on_the_move_rss", "e_flux", "residency_unlimited"];
const weeklySources: CollectionSource[] = ["artist_communities_ongoing", "china_residencies", "nyfa", "artistcalls"];
const hour = 60 * 60 * 1000;
const day = 24 * hour;

export function collectionInterval(source: CollectionSource) {
  return (frequentSources.includes(source) ? 6 : weeklySources.includes(source) ? 168 : 24) * hour;
}

export function dueCollectionSources(sources: readonly CollectionSource[], runs: { source_key: string; started_at: string }[], now: Date) {
  const latest = new Map<string, number>();
  for (const run of runs) latest.set(run.source_key, Math.max(latest.get(run.source_key) ?? 0, Date.parse(run.started_at)));
  return sources.filter((source) => {
    const last = latest.get(source);
    const interval = collectionInterval(source);
    // UTC slots for six-hour collection; Singapore calendar day/week for slower sources.
    // Monday 1970-01-05 is the weekly anchor. Missed slots catch up on next run.
    const offset = interval === 6 * hour ? 0 : 8 * hour - (interval === 7 * day ? 4 * day : 0);
    return last === undefined || Math.floor((now.getTime() + offset) / interval) > Math.floor((last + offset) / interval);
  });
}

export function freshSourceObservations(observations: (CollectionObservation & { channel: CollectionSource })[], source: CollectionSource, startedAt: Date) {
  return observations.filter(({ channel, fetchedAt }) => channel === source && Date.parse(fetchedAt) >= startedAt.getTime());
}

export function needsClosingRefresh(observation: CollectionObservation, row: ExistingCollectedOpportunity, now: Date) {
  if (row.publication_status !== "published" || row.verification_status !== "source_listed"
    || row.collection_source_url !== observation.item.sourceUrl) return false;
  const closeAt = getConservativeCloseAt({ deadline_precision: row.deadline_at ? "exact_timestamp" : "date_only",
    deadline_at: row.deadline_at ?? null, deadline_date: row.deadline_date ?? null });
  return Boolean(closeAt && closeAt > now && closeAt.getTime() - now.getTime() <= 14 * 24 * hour
    && Math.floor((now.getTime() + 8 * hour) / day) > Math.floor((Date.parse(observation.fetchedAt) + 8 * hour) / day));
}
