import { readFile } from "node:fs/promises";
import type { Json } from "../src/lib/supabase/database.types";
import { createCollectionClient, parseCollectionArguments } from "./collect";
import { collectSource } from "../src/modules/collection/service";
import { collectionOverridesSchema, prepareSourceListings } from "../src/modules/collection/prepare";
import { readPreparationInputs, stageSourceListingDrafts } from "../src/modules/collection/repository";

async function main() {
  const args = process.argv.slice(2);
  const publish = args.includes("--publish-source-listed");
  const fromInbox = args.includes("--from-inbox");
  const options = parseCollectionArguments(args.filter((arg) => !["--publish-source-listed", "--from-inbox"].includes(arg)));
  if (publish && options.target === "preview") throw new Error("Publishing requires an explicit database target");
  const client = createCollectionClient(options.target === "preview" ? "local" : options.target, options.projectRef)!;
  if (!fromInbox) {
    if (options.target === "preview") throw new Error("Preview uses --from-inbox; use catalog:collect for source-only preview");
    let collected = 0;
    for (const source of options.sources) {
      const { items, ...summary } = await collectSource(source, { client });
      collected += items.length;
      console.log(JSON.stringify({ collection: summary }));
      if (summary.errors.length) process.exitCode = 1;
    }
    if (!collected) throw new Error("No source read succeeded; preparation was not started");
  }
  const overrides = collectionOverridesSchema.parse(JSON.parse(await readFile("data/collection/on-the-move.json", "utf8")));
  const { observations, existing, organizations } = await readPreparationInputs(client);
  const result = prepareSourceListings(observations, overrides, existing, new Date(), organizations);
  console.log(JSON.stringify({ target: options.target, prepared: result.drafts.length, held: result.held,
    opportunities: result.drafts.map((draft) => ({ slug: draft.opportunity.slug, title: draft.opportunity.titleEn })) }, null, 2));
  if (options.target === "preview") return;
  const staged = await stageSourceListingDrafts(client, result.drafts);
  let published = 0;
  let heldDrafts = 0;
  if (publish) for (const draft of result.drafts) {
    // Comparison and publication share one database row lock and transaction.
    const { data, error } = await client.rpc("publish_source_listing_draft", {
      target_slug: draft.opportunity.slug, expected_payload: draft as unknown as Json,
    });
    if (error) throw error;
    if (data) published += 1;
    else heldDrafts += 1;
  }
  console.log(JSON.stringify({ staged, published, heldDrafts, officialVerification: "not automated" }));
}

main().catch(() => {
  console.error("Catalog sync stopped; inspect the source results, target and prepared drafts. Credentials were not printed.");
  process.exitCode = 1;
});
