import { createCollectionClient, parseCollectionArguments } from "./collect";
import { refreshPublishedSourceDetails } from "../src/modules/collection/service";

async function main() {
  const options = parseCollectionArguments(process.argv.slice(2));
  if (options.target === "preview") throw new Error("Choose --local or an explicitly selected production project");
  const client = createCollectionClient(options.target, options.projectRef)!;
  console.log(JSON.stringify({ target: options.target, project: options.projectRef,
    scope: "Refresh evidence for existing published source listings only; no catalog publication" }));
  await refreshPublishedSourceDetails(client, options.sources, (value) => {
    console.log(JSON.stringify(value));
    if (Array.isArray(value.errors) && value.errors.length) process.exitCode = 1;
  });
}

main().catch(() => {
  console.error("Detail refresh stopped; check source availability and target configuration. Credentials were not printed.");
  process.exitCode = 1;
});
