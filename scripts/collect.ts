import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import type { Database } from "../src/lib/supabase/database.types";
import { collectSource } from "../src/modules/collection/service";
import { collectionSourceSchema, type CollectionSource } from "../src/modules/collection/schemas";

export function parseCollectionArguments(args: string[]): {
  sources: readonly CollectionSource[];
  target: "preview" | "local" | "production";
  projectRef: string | undefined;
} {
  let requested = "all";
  let target: "preview" | "local" | "production" = "preview";
  let targetCount = 0;
  let projectRef: string | undefined;
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--") continue;
    if (arg === "--source" || arg === "--project-ref") {
      const value = args[++index];
      if (!value || value.startsWith("--")) throw new Error(`${arg} requires a value`);
      if (arg === "--source") requested = value;
      else projectRef = value;
    } else if (arg === "--dry-run" || arg === "--local" || arg === "--production") {
      target = arg === "--dry-run" ? "preview" : arg === "--local" ? "local" : "production";
      targetCount += 1;
    } else {
      throw new Error("Unknown collection argument");
    }
  }
  if (targetCount > 1) throw new Error("Choose one collection target");
  if (target === "production" && (!projectRef || !/^[a-z0-9]{20}$/u.test(projectRef))) {
    throw new Error("Production collection requires --project-ref");
  }
  if (target !== "production" && projectRef) throw new Error("--project-ref requires --production");
  const sources = requested === "all" ? collectionSourceSchema.options : [collectionSourceSchema.parse(requested)];
  return { sources, target, projectRef };
}

export function assertProductionTarget(projectRef: string, url: string) {
  const target = new URL(url);
  if (target.origin !== `https://${projectRef}.supabase.co` || target.pathname !== "/"
    || target.username || target.password || target.search || target.hash) {
    throw new Error("Production URL must match the explicitly selected project");
  }
}

export function createCollectionClient(target: "preview" | "local" | "production", projectRef?: string) {
  // Preview and local runs never load production credentials.
  let client;
  if (target === "local") {
    const local = JSON.parse(execFileSync("pnpm", ["exec", "supabase", "status", "-o", "json"], {
      encoding: "utf8", stdio: ["ignore", "pipe", "ignore"],
    }));
    if (local.API_URL !== "http://127.0.0.1:54321" || !local.SERVICE_ROLE_KEY) {
      throw new Error("Expected the project local Supabase API on 127.0.0.1:54321");
    }
    client = createClient<Database>(local.API_URL, local.SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  } else if (target === "production" && projectRef) {
    if (process.env.GITHUB_ACTIONS === "true") {
      if (process.env.SUPABASE_PROJECT_REF !== projectRef) {
        throw new Error("GitHub Actions must supply the matching Supabase project ref");
      }
    } else {
      const linkedRef = readFileSync(resolve("supabase/.temp/project-ref"), "utf8").trim();
      if (linkedRef !== projectRef) throw new Error("Linked project does not match --project-ref");
      config({ path: ".env.import.local", quiet: true });
    }
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SECRET_KEY;
    if (!url || !key) throw new Error("Production collection credentials are missing");
    if (process.env.SUPABASE_PROJECT_REF && process.env.SUPABASE_PROJECT_REF !== projectRef) {
      throw new Error("Configured project does not match --project-ref");
    }
    assertProductionTarget(projectRef, url);
    client = createClient<Database>(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}

async function main() {
  const { sources, target, projectRef } = parseCollectionArguments(process.argv.slice(2));
  const client = createCollectionClient(target, projectRef);
  console.log(target === "production" ? `Target: production ${projectRef} collection inbox only`
    : target === "local" ? "Target: local Supabase collection inbox only" : "Preview only; no database writes");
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

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(() => {
    console.error("Collection could not start; check the source, target and Supabase configuration. Credentials were not printed.");
    process.exitCode = 1;
  });
}
