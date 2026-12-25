import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/lib/supabase/database.types";
import { collectionItemSchema, collectionSourceSchema, type CollectionItem, type CollectionSource } from "@/modules/collection/schemas";
import type { CollectionObservation, ExistingCollectedOpportunity } from "@/modules/collection/prepare";
import type { CatalogImportDraft } from "@/modules/opportunities/import";
import type { ClassificationCatalogRow, ClassificationDraft } from "@/modules/collection/classification";

type Client = SupabaseClient<Database>;

// PostgREST limits individual responses. Stable ordered pages retain all
// evidence and existing identities as the catalog grows past 1,000 rows.
async function readAll<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>) {
  const result: T[] = [];
  const size = 250;
  for (let from = 0; ; from += size) {
    const { data, error } = await page(from, from + size - 1);
    if (error) throw error;
    if (!data) throw new Error("Missing catalog page");
    result.push(...data);
    if (data.length < size) return result;
  }
}

export function readCollectionRuns(client: Client, since: Date) {
  return readAll((from, to) => client.from("catalog_collection_runs").select("source_key, started_at, status")
    .gte("started_at", since.toISOString()).order("started_at", { ascending: false }).order("id").range(from, to));
}

export async function assertClassificationReady(client: Client) {
  const { error } = await client.from("residency_programs").select("classification_evidence").limit(0);
  if (error) throw new Error("Apply the reviewed classification migration before catalog writes");
}

export function latestObservations(rows: Array<{ observations: Json }>, preferredHashes?: ReadonlyMap<string | null, string | null>): (CollectionObservation & { channel: CollectionSource })[] {
  return rows.map((row) => {
    const values = Object.entries(row.observations as Record<string, {
      payload: unknown; fetchedAt: string; contentHash: string;
    }>).sort((a, b) => b[1].fetchedAt.localeCompare(a[1].fetchedAt));
    const latest = collectionItemSchema.parse(values[0][1].payload);
    const preferred = preferredHashes?.get(latest.sourceUrl);
    const [channel, observation] = values.find(([, value]) => value.contentHash === preferred) ?? values[0];
    return { channel: collectionSourceSchema.parse(channel), item: observation === values[0][1] ? latest : collectionItemSchema.parse(observation.payload),
      fetchedAt: observation.fetchedAt, contentHash: observation.contentHash };
  });
}

export async function readClassificationInputs(client: Client) {
  const [inbox, catalog] = await Promise.all([
    readAll((from, to) => client.from("catalog_collection_items").select("observations").order("source_url").range(from, to)),
    readAll((from, to) => client.from("opportunities").select("slug, title_en, publication_status, verification_status, collection_source_url, collection_content_hash, updated_at, application_open_at, deadline_precision, deadline_date, deadline_at, residency_programs!inner(*)").order("slug").range(from, to)),
  ]);
  // Classification must use the exact published observation, even if another
  // channel has collected a newer version of the same source URL.
  const rows = catalog as unknown as ClassificationCatalogRow[];
  const publishedHashes = new Map(rows.map(row => [row.collection_source_url, row.collection_content_hash]));
  return { observations: latestObservations(inbox, publishedHashes), rows };
}

export async function stageClassificationDrafts(client: Client, drafts: ClassificationDraft[]) {
  let staged = 0;
  for (const draft of drafts) {
    const { data, error } = await client.from("catalog_import_drafts").upsert({
      opportunity_slug: draft.opportunitySlug, payload: draft as unknown as Json,
    }, { onConflict: "opportunity_slug", ignoreDuplicates: true }).select("opportunity_slug");
    if (error) throw error;
    staged += data.length;
  }
  return staged;
}

export async function publishClassificationDrafts(client: Client, drafts: ClassificationDraft[]) {
  let published = 0;
  for (const draft of drafts) {
    const { data, error } = await client.rpc("publish_program_classification_draft", {
      target_slug: draft.opportunitySlug, expected_payload: draft as unknown as Json,
    });
    if (error) throw error;
    if (data) published += 1;
  }
  return { published, held: drafts.length - published };
}

export async function readPreparationInputs(client: Client, observedSince?: Date) {
  const [inbox, catalog, organizations] = await Promise.all([
    readAll((from, to) => {
      const query = client.from("catalog_collection_items").select("observations").order("source_url").range(from, to);
      return observedSince ? query.gte("last_seen_at", observedSince.toISOString()) : query;
    }),
    readAll((from, to) => client.from("opportunities").select("slug, publication_status, verification_status, collection_source_url, collection_content_hash, preparation_fingerprint, title_en, application_url, source_url, deadline_date, deadline_at, updated_at, risk_notes_en, residency_programs(city_zh, city_en)").order("slug").range(from, to)),
    readAll((from, to) => client.from("organizations").select("slug, name_en, publication_status").order("slug").range(from, to)),
  ]);
  const observations = latestObservations(inbox);
  return { observations, existing: catalog as ExistingCollectedOpportunity[], organizations };
}

export async function stageSourceListingDrafts(client: Client, drafts: CatalogImportDraft[]) {
  let staged = 0;
  for (const draft of drafts) {
    // An unreviewed source update must not overwrite an approved editor draft.
    const { data, error } = await client.from("catalog_import_drafts").upsert({
      opportunity_slug: draft.opportunity.slug, payload: draft as unknown as Json,
    }, { onConflict: "opportunity_slug", ignoreDuplicates: true }).select("opportunity_slug");
    if (error) throw error;
    staged += data?.length ?? 0;
  }
  return staged;
}

export async function archiveClosedSourceListing(client: Client, closure: { slug: string; sourceUrl: string; updatedAt: string }) {
  // One conditional write: a concurrently edited or upgraded record is held.
  const { data, error } = await client.from("opportunities").update({ publication_status: "archived" })
    .eq("slug", closure.slug).eq("collection_source_url", closure.sourceUrl)
    .eq("verification_status", "source_listed").eq("publication_status", "published")
    .eq("updated_at", closure.updatedAt).select("slug");
  if (error) throw error;
  return data.length === 1;
}

export async function startCollectionRun(client: Client, source: CollectionSource) {
  const { data, error } = await client.from("catalog_collection_runs")
    .insert({ source_key: source }).select("id").single();
  if (error) throw error;
  return data.id;
}

export async function recordCollectionItem(client: Client, source: CollectionSource, item: CollectionItem) {
  const { data, error } = await client.rpc("record_catalog_collection_item", {
    channel: source,
    candidate: item as unknown as Json,
  });
  if (error) throw error;
  return data;
}

export async function finishCollectionRun(
  client: Client,
  id: string,
  result: { discovered: number; residencies: number; changed: number; errors: string[] },
) {
  const { error } = await client.from("catalog_collection_runs").update({
    finished_at: new Date().toISOString(),
    status: result.errors.length ? (result.residencies ? "partial" : "failed") : "succeeded",
    discovered_count: result.discovered,
    residency_count: result.residencies,
    changed_count: result.changed,
    error_messages: result.errors,
  }).eq("id", id);
  if (error) throw error;
}
