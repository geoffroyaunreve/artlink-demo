import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/lib/supabase/database.types";
import { collectionItemSchema, type CollectionItem, type CollectionSource } from "@/modules/collection/schemas";
import type { CollectionObservation, ExistingCollectedOpportunity } from "@/modules/collection/prepare";
import type { CatalogImportDraft } from "@/modules/opportunities/import";

type Client = SupabaseClient<Database>;

export async function readPreparationInputs(client: Client) {
  const [inbox, catalog, organizations] = await Promise.all([
    client.from("catalog_collection_items").select("observations"),
    client.from("opportunities").select("slug, publication_status, verification_status, collection_source_url, collection_content_hash, preparation_fingerprint, title_en, application_url, source_url, deadline_date, deadline_at"),
    client.from("organizations").select("slug, name_en, publication_status"),
  ]);
  if (inbox.error) throw inbox.error;
  if (catalog.error) throw catalog.error;
  if (organizations.error) throw organizations.error;
  const observations: CollectionObservation[] = inbox.data.map((row) => {
    const values = Object.values(row.observations as Record<string, {
      payload: unknown; fetchedAt: string; contentHash: string;
    }>).sort((a, b) => b.fetchedAt.localeCompare(a.fetchedAt));
    const observation = values[0];
    return { item: collectionItemSchema.parse(observation.payload), fetchedAt: observation.fetchedAt, contentHash: observation.contentHash };
  });
  return { observations, existing: catalog.data as ExistingCollectedOpportunity[], organizations: organizations.data };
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
