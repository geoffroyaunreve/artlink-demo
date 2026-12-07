import { describe, expect, it } from "vitest";
import datasetJson from "../../../data/opportunities/gate-1.json";
import { parseResidencyDataset } from "@/modules/opportunities/import";

describe("residency dataset schema", () => {
  it("accepts ten verified Gate 1 records and preserves official deadline wording", () => {
    const dataset = parseResidencyDataset(datasetJson);
    const opportunities = dataset.organizations.flatMap((organization) =>
      organization.residencyPrograms.flatMap((program) => program.opportunities),
    );
    const deadline = opportunities[0].deadline;

    expect(opportunities).toHaveLength(10);
    expect(new Set(opportunities.map((opportunity) => opportunity.slug)).size).toBe(10);
    expect(opportunities.every((opportunity) => (
      opportunity.verificationStatus === "verified"
      && opportunity.publicationStatus === "published"
    ))).toBe(true);
    expect(deadline.rawText).toBe("September 30, 2026 (11:59 PM Central Mexico Time)");
    expect(deadline.precision).toBe("exact_timestamp");
    const englishOnly = parseResidencyDataset(datasetJson);
    englishOnly.organizations[0].residencyPrograms[0].opportunities[0].titleZh = null;
    expect(() => parseResidencyDataset(englishOnly)).not.toThrow();
  });

  it("rejects a date-only deadline that asserts an exact timestamp", () => {
    const invalid = structuredClone(datasetJson);
    const deadline = invalid.organizations[0].residencyPrograms[0].opportunities[0].deadline;
    Object.assign(deadline, {
      precision: "date_only",
      date: "2026-09-30",
    });

    expect(() => parseResidencyDataset(invalid)).toThrow();
  });

  it("requires sourced city-level coordinates and allows an old import to omit them", () => {
    const valid = parseResidencyDataset(datasetJson);
    expect(valid.organizations.flatMap((organization) => organization.residencyPrograms)
      .filter((program) => program.mapLocation)).toHaveLength(8);

    const invalid = structuredClone(datasetJson);
    Object.assign(invalid.organizations[0].residencyPrograms[0], {
      mapLocation: { latitude: 91, longitude: 0, sourceUrl: "http://example.org" },
    });
    expect(() => parseResidencyDataset(invalid)).toThrow();

    const oldDraft = structuredClone(datasetJson);
    delete (oldDraft.organizations[0].residencyPrograms[0] as { mapLocation?: unknown }).mapLocation;
    expect(parseResidencyDataset(oldDraft).organizations[0].residencyPrograms[0].mapLocation).toBeUndefined();
  });
});
