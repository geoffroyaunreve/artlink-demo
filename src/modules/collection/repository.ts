import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/lib/supabase/database.types";
import type { CollectionItem, CollectionSource } from "@/modules/collection/schemas";

type Client = SupabaseClient<Database>;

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
