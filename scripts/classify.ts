import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { createCollectionClient, parseCollectionArguments } from "./collect";
import { classificationDraftSchema, planClassifications } from "../src/modules/collection/classification";
import { assertClassificationReady, publishClassificationDrafts, readClassificationInputs, stageClassificationDrafts } from "../src/modules/collection/repository";

const reviewSchema = z.object({
  schemaVersion: z.literal(1), project: z.string(), createdAt: z.iso.datetime(),
  drafts: z.array(classificationDraftSchema),
});

async function main() {
  const args: string[] = [];
  let report: string | undefined;
  let reviewFile: string | undefined;
  let action: "stage" | "publish" | undefined;
  const input = process.argv.slice(2);
  for (let index = 0; index < input.length; index++) {
    const arg = input[index];
    if (arg === "--report" || arg === "--review-file") {
      const value = input[++index];
      if (!value || value.startsWith("--")) throw new Error(`${arg} requires a path`);
      if (arg === "--report") report = value;
      else reviewFile = value;
    } else if (arg === "--stage" || arg === "--publish") {
      if (action) throw new Error("Choose draft staging or explicit publication");
      action = arg === "--stage" ? "stage" : "publish";
    } else args.push(arg);
  }
  const options = parseCollectionArguments(args);
  if (args.includes("--source")) throw new Error("Classification reviews cover the existing catalog; --source is not supported");
  if (action && (options.target === "preview" || !reviewFile)) throw new Error("Writes require an explicit target and --review-file");
  if (!action && reviewFile) throw new Error("Choose --stage or --publish with a reviewed file");
  const project = options.target === "production" ? options.projectRef! : "local";
  const client = createCollectionClient(options.target === "production" ? "production" : "local", options.projectRef)!;
  if (action) {
    const review = reviewSchema.parse(JSON.parse(await readFile(reviewFile!, "utf8")));
    if (review.project !== project) throw new Error("Review file target does not match the selected project");
    await assertClassificationReady(client);
    console.log(JSON.stringify({ project, action, reviewed: review.drafts.length,
      ...(action === "stage" ? { staged: await stageClassificationDrafts(client, review.drafts) }
        : await publishClassificationDrafts(client, review.drafts)) }));
    return;
  }
  const { observations, rows } = await readClassificationInputs(client);
  const result = planClassifications(observations, rows, new Date());
  const review = reviewSchema.parse({ schemaVersion: 1, project, createdAt: new Date().toISOString(), drafts: result.drafts });
  if (report) await writeFile(report, `${JSON.stringify(review, null, 2)}\n`, { flag: "wx" });
  const categories: Record<string, number> = {};
  for (const draft of result.drafts) categories[draft.categoryCode ?? "unclassified"] = (categories[draft.categoryCode ?? "unclassified"] ?? 0) + 1;
  console.log(JSON.stringify({ project, writes: 0, prepared: result.drafts.length, categories, held: result.held,
    report: report ?? null, changes: result.drafts.map((draft) => ({
      slug: draft.opportunitySlug, before: rows.find((row) => row.slug === draft.opportunitySlug)?.residency_programs.category_code,
      after: draft.categoryCode, disciplines: draft.disciplineCodes,
    })) }, null, 2));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(() => {
    console.error("Classification stopped; check the target, reviewed file and pending migration. Credentials were not printed.");
    process.exitCode = 1;
  });
}
