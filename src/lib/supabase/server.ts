import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

let catalogClient: ReturnType<typeof createClient<Database>> | undefined;

function requireEnvironmentVariable(name: string) {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

export function getServerSupabaseClient() {
  if (!catalogClient) {
    catalogClient = createClient<Database>(
      requireEnvironmentVariable("NEXT_PUBLIC_SUPABASE_URL"),
      requireEnvironmentVariable("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      },
    );
  }

  return catalogClient;
}
