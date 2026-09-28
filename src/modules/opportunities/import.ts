import { residencyDatasetSchema, type ResidencyDataset } from "@/modules/opportunities/schemas";

export type CatalogImportDraft = {
  schemaVersion: 1;
  organization: Omit<ResidencyDataset["organizations"][number], "residencyPrograms">;
  residencyProgram: Omit<
    ResidencyDataset["organizations"][number]["residencyPrograms"][number],
    "opportunities"
  >;
  opportunity: ResidencyDataset["organizations"][number]["residencyPrograms"][number]["opportunities"][number];
};

export function parseResidencyDataset(input: unknown) {
  return residencyDatasetSchema.parse(input);
}

export function buildCatalogImportDrafts(dataset: ResidencyDataset): CatalogImportDraft[] {
  return dataset.organizations.flatMap(({ residencyPrograms, ...organization }) =>
    residencyPrograms.flatMap(({ opportunities, ...residencyProgram }) =>
      opportunities.map((opportunity) => ({
        schemaVersion: dataset.schemaVersion,
        organization,
        residencyProgram,
        opportunity,
      })),
    ),
  );
}

export function assertLaunchDatasetQuality(
  dataset: ResidencyDataset,
  checkedOn: Date,
  requiredCount = 10,
) {
  const opportunities = buildCatalogImportDrafts(dataset).map((draft) => draft.opportunity);
  if (opportunities.length < requiredCount) {
    throw new Error(`Launch dataset requires at least ${requiredCount} opportunities; found ${opportunities.length}`);
  }

  const launchWindowStart = new Date(Date.UTC(
    checkedOn.getUTCFullYear(),
    checkedOn.getUTCMonth(),
    checkedOn.getUTCDate(),
  ));
  launchWindowStart.setUTCDate(launchWindowStart.getUTCDate() - 7);
  const stale = opportunities.filter((opportunity) => {
    if (opportunity.verificationStatus !== "verified" || opportunity.publicationStatus !== "published") {
      return true;
    }
    return new Date(`${opportunity.sourceCheckedAt}T00:00:00.000Z`) < launchWindowStart;
  });

  if (stale.length) {
    throw new Error(
      `Launch verification failed for: ${stale.map((opportunity) => opportunity.slug).join(", ")}`,
    );
  }
}
