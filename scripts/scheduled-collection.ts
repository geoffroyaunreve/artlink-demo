import { readFile } from "node:fs/promises";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "../src/lib/supabase/database.types";
import { createCollectionClient, parseCollectionArguments } from "./collect";
import { collectSource, refreshPublishedSourceDetails } from "../src/modules/collection/service";
import type { CollectionSource } from "../src/modules/collection/schemas";
import { collectionOverridesSchema, planSourceClosures, prepareSourceListings, type CollectionOverrides } from "../src/modules/collection/prepare";
import { archiveClosedSourceListing, assertClassificationReady, readPreparationInputs, stageSourceListingDrafts,
  readClassificationInputs, stageClassificationDrafts, publishClassificationDrafts, readCollectionRuns } from "../src/modules/collection/repository";
import { planClassifications } from "../src/modules/collection/classification";
import { collectionRunHealth, dueCollectionSources, freshSourceObservations, isActiveCollectionRun, needsClosingRefresh,
  scheduledProductionSources } from "../src/modules/collection/schedule";

async function main() {
  const args = process.argv.slice(2);
  const planOnly = args.includes("--plan");
  const options = parseCollectionArguments(args.filter((argument) => argument !== "--plan"));
  if (options.target === "preview") throw new Error("Choose an explicit database target; --plan performs read-only scheduling");
  const client = createCollectionClient(options.target, options.projectRef)!;
  const sources = options.sources.filter((source) => options.target === "local" || scheduledProductionSources.includes(source));
  const start = new Date();
  const historyDays = planOnly ? 15 : 8;
  const runs = await readCollectionRuns(client, new Date(start.getTime() - historyDays * 24 * 60 * 60 * 1000));
  const active = runs.filter((run) => isActiveCollectionRun(run, start));
  if (!planOnly && active.length) {
    throw new Error("Another collection run is active; retry at the next scheduled tick");
  }
  const due = dueCollectionSources(sources, runs, start);
  const interruptedRuns = runs.filter((run) => run.status === "running" && !isActiveCollectionRun(run, start))
    .map(({ source_key, started_at }) => ({ source_key, started_at }));
  console.log(JSON.stringify({ target: options.target, project: options.projectRef, planOnly, due, interruptedRuns,
    ...(planOnly ? { historyDays, activeRuns: active.map(({ source_key, started_at }) => ({ source_key, started_at })),
      sourceHealth: collectionRunHealth(sources, runs, start) } : {}),
    excluded: options.sources.filter((source) => !sources.includes(source)) }));
  if (planOnly) return;
  await assertClassificationReady(client);
  const overrides = collectionOverridesSchema.parse(JSON.parse(await readFile("data/collection/on-the-move.json", "utf8")));
  const failed = new Set<string>();
  const totals = { fresh: 0, prepared: 0, staged: 0, published: 0, archivedClosed: 0, heldDrafts: 0 };
  for (const source of due) {
    const sourceStart = new Date();
    try {
      const result = await collectSource(source, { client });
      const summary = { source, discovered: result.discovered, residencies: result.residencies, changed: result.changed, errors: result.errors };
      console.log(JSON.stringify({ collection: summary }));
      if (summary.errors.length) { failed.add(source); process.exitCode = 1; }
      if (!result.residencies) continue;
    } catch {
      failed.add(source); process.exitCode = 1;
      console.error(JSON.stringify({ source, error: "Collection did not complete; check run log" }));
      continue;
    }
    // Commit each completed source before starting another potentially slow crawl.
    await publishFreshSource(client, source, sourceStart, overrides, totals, "collection");
  }
  for (const source of due.filter((source) => !failed.has(source))) {
    const refreshStart = new Date();
    let refreshed = false;
    await refreshPublishedSourceDetails(client, [source], (record) => {
      console.log(JSON.stringify({ closingRefresh: record }));
      if (Array.isArray(record.errors) && record.errors.length) process.exitCode = 1;
      if (typeof record.residencies === "number" && record.residencies > 0) refreshed = true;
    }, (observation, row) => needsClosingRefresh(observation, row, new Date()));
    if (refreshed) await publishFreshSource(client, source, refreshStart, overrides, totals, "closingRefresh");
  }
  console.log(JSON.stringify({ totals }));
}

async function publishFreshSource(client: SupabaseClient<Database>, source: CollectionSource, startedAt: Date,
  overrides: CollectionOverrides, totals: { fresh: number; prepared: number; staged: number; published: number; archivedClosed: number; heldDrafts: number },
  phase: "collection" | "closingRefresh") {
  // A failed source/read never causes inferred closure. Only observations actually
  // saved by this channel in the current batch are prepared; older inbox items remain untouched.
  const { observations, existing, organizations } = await readPreparationInputs(client, startedAt);
  const fresh = freshSourceObservations(observations, source, startedAt);
  if (!fresh.length) return;
  const prepared = prepareSourceListings(fresh, overrides, existing, new Date(), organizations);
  const heldByReason: Record<string, number> = {};
  for (const entry of prepared.held) heldByReason[entry.reason] = (heldByReason[entry.reason] ?? 0) + 1;
  const staged = await stageSourceListingDrafts(client, prepared.drafts);
  let published = 0;
  let archivedClosed = 0;
  const publishedSlugs = new Set<string>();
  for (const closure of planSourceClosures(fresh, existing)) {
    if (await archiveClosedSourceListing(client, closure)) archivedClosed += 1;
  }
  for (const draft of prepared.drafts) {
    const { data, error } = await client.rpc("publish_source_listing_draft", {
      target_slug: draft.opportunity.slug, expected_payload: draft as unknown as Json,
    });
    if (error) throw error;
    if (data) { published += 1; publishedSlugs.add(draft.opportunity.slug); }
  }
  // Reconcile classification evidence only for source listings published in this run.
  if (publishedSlugs.size) {
    const input = await readClassificationInputs(client);
    const { drafts } = planClassifications(input.observations, input.rows, new Date());
    const selected = drafts.filter((draft) => publishedSlugs.has(draft.opportunitySlug));
    await stageClassificationDrafts(client, selected);
    console.log(JSON.stringify({ source, phase, classification: await publishClassificationDrafts(client, selected) }));
  }
  const heldDrafts = prepared.drafts.length - published;
  const summary = { fresh: fresh.length, prepared: prepared.drafts.length, staged, published, archivedClosed, heldDrafts };
  for (const key of Object.keys(summary) as Array<keyof typeof summary>) totals[key] += summary[key];
  console.log(JSON.stringify({ source, phase, ...summary, heldByReason }));
  if (heldDrafts > 0) process.exitCode = 1;
}

main().catch(() => {
  console.error("Scheduled collection stopped; inspect run logs, target and database availability. Credentials were not printed.");
  process.exitCode = 1;
});
