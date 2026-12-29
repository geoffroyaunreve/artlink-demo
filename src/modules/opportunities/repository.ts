import { getServerSupabaseClient } from "@/lib/supabase/server";
import type { OpportunityCatalogRow } from "@/modules/opportunities/mapper";

const catalogSelection = `
  *,
  residency_programs!inner (
    *,
    organizations!inner (*)
  )
`;

export async function findPublishedOpportunityRows(slugs?: string[]) {
  const client = getServerSupabaseClient();
  const rows: OpportunityCatalogRow[] = [];
  const pageSize = 250;
  for (let offset = 0; ; offset += pageSize) {
    const query = client.from("opportunities").select(catalogSelection)
      .eq("publication_status", "published").in("verification_status", ["verified", "source_listed"]);
    if (slugs) query.in("slug", slugs);
    const { data, error } = await query.order("slug").range(offset, offset + pageSize - 1);
    if (error) throw new Error(`Unable to load residency opportunities: ${error.message}`, { cause: error });
    rows.push(...data as unknown as OpportunityCatalogRow[]);
    if (data.length < pageSize) return rows;
  }
}

export async function findPublishedOpportunityRowBySlug(slug: string) {
  const { data, error } = await getServerSupabaseClient()
    .from("opportunities")
    .select(catalogSelection)
    .eq("slug", slug)
    .eq("publication_status", "published")
    .in("verification_status", ["verified", "source_listed"])
    .maybeSingle();

  if (error) {
    throw new Error(`Unable to load residency opportunity ${slug}: ${error.message}`, { cause: error });
  }

  return data as unknown as OpportunityCatalogRow | null;
}
