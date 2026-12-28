import { describe, expect, it } from "vitest";
import { emptyPreferences, hasPreferences, preferenceSchema } from "./preferences";

describe("residency preferences", () => {
  it("limits account data to preference fields when applying to the catalogue", () => {
    expect(hasPreferences(emptyPreferences)).toBe(false);
    const stored = { ...emptyPreferences, country: "JP", discipline: "music-sound", stipendProvided: true };
    const parsed = preferenceSchema.parse({ ...stored, query: "private", verification: "verified" });
    expect(parsed).toEqual(stored);
    expect(hasPreferences(parsed)).toBe(true);
  });

  it.each([
    { country: "Japan" },
    { category: "invalid" },
    { region: "invalid" },
    { stipendProvided: "true" },
    { applicationFeeLimit: { amount: 0, currency: "$" } },
    { applicationFeeLimit: { amount: -1, currency: "EUR" } },
    { applicationFeeLimit: { amount: 0.001, currency: "EUR" } },
    { applicationFeeLimit: { amount: 1, currency: "EUR" }, noApplicationFee: true },
  ])("rejects invalid preference data %o", value => {
    expect(preferenceSchema.safeParse({ ...emptyPreferences, ...value }).success).toBe(false);
  });
});
