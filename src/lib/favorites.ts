import { getBrowserSupabase } from "@/lib/supabase/browser";

export type SavedEntry = {
  opportunity_slug: string;
  group_id: string | null;
  note: string;
  reminder_days: number | null;
};

export async function readFavorites(userId: string, signal: AbortSignal) {
  const entries: SavedEntry[] = [];
  const pageSize = 500;
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await getBrowserSupabase().from("saved_opportunities")
      .select("opportunity_slug,group_id,note,reminder_days").eq("user_id", userId)
      .order("created_at", { ascending: false }).order("opportunity_slug")
      .range(offset, offset + pageSize - 1).abortSignal(signal);
    if (error) throw error;
    entries.push(...data);
    if (data.length < pageSize) return entries;
  }
}

export async function setFavorite(userId: string, slug: string, save: boolean) {
  const table = getBrowserSupabase().from("saved_opportunities");
  const { error } = save
    ? await table.upsert({ user_id: userId, opportunity_slug: slug }, { ignoreDuplicates: true })
    : await table.delete().eq("user_id", userId).eq("opportunity_slug", slug);
  if (error) throw error;
}
