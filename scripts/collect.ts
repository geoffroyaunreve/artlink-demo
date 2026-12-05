import { execFileSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../src/lib/supabase/database.types";
import { collectSource } from "../src/modules/collection/service";
import { collectionSourceSchema } from "../src/modules/collection/schemas";

async function main() {
  const args = process.argv.slice(2).filter((arg) => arg !== "--");
  const sourceIndex = args.indexOf("--source");
  const requested = sourceIndex === -1 ? "all" : args[sourceIndex + 1];
  const sources = requested === "all" ? collectionSourceSchema.options : [collectionSourceSchema.parse(requested)];
  const writeLocal = args.includes("--local");
  if (args.some((arg) => !["--source", requested, "--local", "--dry-run"].includes(arg))) {
    throw new Error("Usage: catalog:collect [--source all|on_the_move_rss|on_the_move_directory] [--dry-run|--local]");
  }
  if (writeLocal && args.includes("--dry-run")) throw new Error("Choose either --dry-run or --local");

  // Never load .env.import.local: it may target production. This first version
  // supports preview and local writes only, with CLI-provided local credentials.
  let client;
  if (writeLocal) {
    const local = JSON.parse(execFileSync("pnpm", ["exec", "supabase", "status", "-o", "json"], {
      encoding: "utf8", stdio: ["ignore", "pipe", "ignore"],
    }));
    if (local.API_URL !== "http://127.0.0.1:54321" || !local.SERVICE_ROLE_KEY) {
      throw new Error("Expected the project local Supabase API on 127.0.0.1:54321");
    }
    client = createClient<Database>(local.API_URL, local.SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  console.log(writeLocal ? "Target: local Supabase collection inbox only" : "Preview only; no database writes");
  for (const source of sources) {
    const { items, ...summary } = await collectSource(source, { client });
    console.log(JSON.stringify({ ...summary, items: items.map((item) => ({
      title: item.title,
      sourceUrl: item.sourceUrl,
      deadline: item.deadline,
      disciplines: item.suggestions.disciplines,
      destinationCountries: item.destinationCountries,
      reviewFlags: item.reviewFlags,
    })) }, null, 2));
    if (summary.errors.length) process.exitCode = 1;
  }
}

main().catch(() => {
  console.error("Collection could not start; check the source option and local Supabase status. Credentials were not printed.");
  process.exitCode = 1;
});
