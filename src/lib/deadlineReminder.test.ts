import { describe, expect, it } from "vitest";
import { reminderCalendar, reminderTime } from "./deadlineReminder";

const now = Date.parse("2027-01-01T00:00:00Z");
const dated = {
  deadlinePrecision: "date_only" as const,
  deadlineDate: "2027-01-15",
  conservativeCloseAt: "2027-01-15T16:00:00.000Z",
};

describe("deadline reminders", () => {
  it("uses 09:00 Beijing time for dates, without treating the catalog cutoff as official", () => {
    expect(reminderTime(dated, 14, now)).toBe(Date.parse("2027-01-01T01:00:00Z"));
    expect(reminderTime(dated, 7, now)).toBe(Date.parse("2027-01-08T01:00:00Z"));
    expect(reminderTime(dated, 3, now)).toBe(Date.parse("2027-01-12T01:00:00Z"));
  });

  it("respects exact timestamps and keeps active reminders until close", () => {
    const exact = { ...dated, deadlinePrecision: "exact_timestamp" as const, conservativeCloseAt: "2027-01-04T03:25:00+09:00" };
    expect(reminderTime(exact, 3, now)).toBe(Date.parse("2026-12-31T18:25:00Z"));
    expect(reminderTime(exact, 3, Date.parse(exact.conservativeCloseAt))).toBeNull();
  });

  it("skips unlisted, rolling and uncertain deadlines", () => {
    expect(reminderTime(undefined, 3, now)).toBeNull();
    expect(reminderTime({ ...dated, deadlinePrecision: "not_applicable" }, 3, now)).toBeNull();
    expect(reminderTime({ ...dated, deadlinePrecision: "ambiguous" }, 3, now)).toBeNull();
  });

  it("creates one timed event with a display alarm and safe UTF-8 lines", () => {
    const title = "艺术驻留".repeat(20) + ",a;b\\c\r\nBEGIN:VEVENT";
    const file = reminderCalendar({ slug: "abc", title, deadlineDisplay: "2027-01-15" },
      "en", "https://example.org", reminderTime(dated, 7, now)!, now);
    expect(file.endsWith("END:VCALENDAR\r\n")).toBe(true);
    for (const line of file.split("\r\n")) expect(Buffer.byteLength(line)).toBeLessThanOrEqual(75);
    const unfolded = file.replaceAll("\r\n ", "");
    expect(unfolded.split("\r\nBEGIN:VEVENT")).toHaveLength(2);
    expect(unfolded).toContain("艺术驻留".repeat(20) + "\\,a\\;b\\\\c\\nBEGIN:VEVENT");
    expect(unfolded).toContain("DTSTART:20270108T010000Z");
    expect(unfolded).toContain("URL:https://example.org/en/opportunities/abc");
    expect(unfolded).toContain("BEGIN:VALARM\r\nTRIGGER:PT0S\r\nACTION:DISPLAY");
  });
});
