import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import type { Database, Json } from "../src/lib/supabase/database.types";
import {
  assertLaunchDatasetQuality,
  buildCatalogImportDrafts,
  parseResidencyDataset,
} from "../src/modules/opportunities/import";

config({ path: ".env.import.local", quiet: true });

const DEFAULT_DATASET = "data/opportunities/gate-1.json";
const commands = ["validate", "launch-check", "stage", "publish", "reactivate", "archive"] as const;
type Command = (typeof commands)[number];

function option(name: string) {
  const index = process.argv.indexOf(name);
  return index === -1 ? undefined : process.argv[index + 1];
}

function commandFromArguments(): Command {
  const command = process.argv[2];
  if (!commands.includes(command as Command)) {
    throw new Error(`Command must be one of: ${commands.join(", ")}`);
  }
  return command as Command;
}

async function loadDataset() {
  const file = resolve(option("--file") ?? DEFAULT_DATASET);
  const contents = await readFile(file, "utf8");
  return { dataset: parseResidencyDataset(JSON.parse(contents)), file };
}

function requireEnvironmentVariable(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing ${name}; copy .env.import.example to .env.import.local`);
  return value;
}

function adminClient() {
  return createClient<Database>(
    requireEnvironmentVariable("SUPABASE_URL"),
    requireEnvironmentVariable("SUPABASE_SECRET_KEY"),
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}

async function main() {
  const command = commandFromArguments();

  if (command === "archive") {
    const slug = option("--slug");
    if (!slug) throw new Error("archive requires --slug");
    const { error } = await adminClient().rpc("archive_catalog_opportunity", { target_slug: slug });
    if (error) throw error;
    console.log(`Archived ${slug}`);
    return;
  }

  if (command === "publish" || command === "reactivate") {
    const slug = option("--slug");
    if (!slug) throw new Error(`${command} requires --slug`);
    const { error } = await adminClient().rpc("publish_catalog_import_draft", {
      target_slug: slug,
      reactivate_archived: command === "reactivate",
    });
    if (error) throw error;
    console.log(`${command === "reactivate" ? "Reactivated" : "Published"} ${slug}`);
    return;
  }

  const { dataset, file } = await loadDataset();
  const drafts = buildCatalogImportDrafts(dataset);

  if (command === "validate") {
    console.log(`Validated ${drafts.length} opportunity record(s) from ${file}`);
    return;
  }

  if (command === "launch-check") {
    assertLaunchDatasetQuality(dataset, new Date());
    console.log(`Launch quality check passed for ${drafts.length} opportunity record(s)`);
    return;
  }

  const client = adminClient();
  const { error } = await client.from("catalog_import_drafts").upsert(
    drafts.map((draft) => ({
      opportunity_slug: draft.opportunity.slug,
      payload: draft as unknown as Json,
    })),
    { onConflict: "opportunity_slug" },
  );
  if (error) throw error;
  console.log(`Staged ${drafts.length} draft(s); no published records were changed`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
