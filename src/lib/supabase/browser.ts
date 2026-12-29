import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const accountConfigured = Boolean(url && key);

let client: ReturnType<typeof createClient<Database>> | undefined;

export function getBrowserSupabase() {
  if (!url || !key) throw new Error("Missing Supabase configuration");
  return client ??= createClient<Database>(url, key);
}
