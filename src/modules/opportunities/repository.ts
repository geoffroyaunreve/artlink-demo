import { getServerSupabaseClient } from "@/lib/supabase/server";
import type { OpportunityCatalogRow } from "@/modules/opportunities/mapper";

const catalogSelection = `
  *,
  residency_programs!inner (
    *,
    organizations!inner (*)
  )
`;

export async function findPublishedOpportunityRows() {
  const { data, error } = await getServerSupabaseClient()
    .from("opportunities")
    .select(catalogSelection)
    .eq("publication_status", "published")
    .in("verification_status", ["verified", "source_listed"]);

  if (error) {
    throw new Error(`Unable to load residency opportunities: ${error.message}`, { cause: error });
  }

  return data as unknown as OpportunityCatalogRow[];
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
