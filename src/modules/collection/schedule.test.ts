import { describe, expect, it } from "vitest";
import { collectionInterval, collectionRunHealth, dueCollectionSources, freshSourceObservations, isActiveCollectionRun,
  needsClosingRefresh, scheduledProductionSources } from "@/modules/collection/schedule";
import { sourceCandidate } from "@/modules/collection/directories";
import { latestObservations } from "@/modules/collection/repository";
import type { Json } from "@/lib/supabase/database.types";

const now = new Date("2026-12-20T12:00:00Z");
const sourceUrl = "https://resartis.org/open-call/test/";
const observation = { fetchedAt: "2026-12-19T11:00:00Z", contentHash: "test",
  item: sourceCandidate({ sourceUrl, title: "Test residency", sourceCategories: [] }, {}) };
const row = { slug: "test", publication_status: "published", verification_status: "source_listed", collection_source_url: sourceUrl,
  collection_content_hash: null, preparation_fingerprint: null, deadline_date: "2026-12-24" };

describe("collection cadence", () => {
  it("distinguishes missed slots from attempts with incomplete coverage and active runs", () => {
    const interrupted = { source_key: "creative_west", status: "running", started_at: "2026-12-20T09:00:00Z" };
    const active = { source_key: "hiap", status: "running", started_at: "2026-12-20T09:00:01Z" };
    const runs = [
      interrupted, active,
      { source_key: "res_artis", status: "succeeded", started_at: "2026-12-19T08:00:00Z" },
      { source_key: "res_artis", status: "partial", started_at: "2026-12-20T08:00:00Z" },
      { source_key: "on_the_move_rss", status: "succeeded", started_at: "2026-12-20T06:00:00Z" },
    ];
    expect(isActiveCollectionRun(interrupted, now)).toBe(false);
    expect(isActiveCollectionRun(active, now)).toBe(true);
    expect(collectionRunHealth(["res_artis", "on_the_move_rss", "creative_west", "hiap", "artistcalls"], runs, now)).toMatchObject([
      { latestAttemptStatus: "partial", due: false, noSuccessInCurrentSlot: true, latestSuccessAt: "2026-12-19T08:00:00Z" },
      { latestAttemptStatus: "succeeded", due: true, noSuccessInCurrentSlot: true, intervalHours: 6 },
      { latestAttemptStatus: "interrupted", due: false, noSuccessInCurrentSlot: true },
      { latestAttemptStatus: "running", due: false, noSuccessInCurrentSlot: true },
      { latestAttemptStatus: null, latestSuccessAt: null, due: true, noSuccessInCurrentSlot: true, intervalHours: 168 },
    ]);
  });
  it("selects six-hour, daily and weekly sources according to last attempt", () => {
    const sources = ["on_the_move_rss", "res_artis", "china_residencies"] as const;
    const runs = sources.map((source_key) => ({ source_key, started_at: "2026-12-20T06:00:00Z" }));
    expect(dueCollectionSources(sources, runs, now)).toEqual(["on_the_move_rss"]);
    expect(dueCollectionSources(sources, runs, new Date("2026-12-21T06:00:00Z"))).toEqual(sources);
    expect(dueCollectionSources(sources, runs, new Date("2026-12-28T06:00:00Z"))).toEqual(sources);
    expect(dueCollectionSources(sources, [], now)).toEqual(sources);
    expect(scheduledProductionSources).toHaveLength(21);
    for (const source of ["banff_centre", "hiap", "tokas", "kyoto_art_center"] as const) {
      expect(scheduledProductionSources).toContain(source);
      expect(collectionInterval(source)).toBe(24 * 60 * 60 * 1000);
    }
    expect(scheduledProductionSources).toContain("artistcalls");
    expect(collectionInterval("artistcalls")).toBe(7 * 24 * 60 * 60 * 1000);
  });
  it("refreshes stale source-listed opportunities closing within 14 days, not expired or editorial records", () => {
    expect(needsClosingRefresh(observation, row, now)).toBe(true);
    expect(needsClosingRefresh({ ...observation, fetchedAt: now.toISOString() }, row, now)).toBe(false);
    expect(needsClosingRefresh(observation, { ...row, deadline_date: "2026-12-19" }, now)).toBe(false);
    expect(needsClosingRefresh(observation, { ...row, deadline_date: "2027-02-01" }, now)).toBe(false);
    expect(needsClosingRefresh(observation, { ...row, verification_status: "verified" }, now)).toBe(false);
    expect(needsClosingRefresh(observation, { ...row, publication_status: "archived" }, now)).toBe(false);
  });
  it("publishes only fresh evidence from the completed channel, including shared directory/RSS URLs", () => {
    const item = sourceCandidate({ sourceUrl: "https://on-the-move.org/news/test", title: "Test residency", sourceCategories: [] }, {});
    const record = (fetchedAt: string, contentHash: string) => ({ payload: item, fetchedAt, contentHash });
    const observations = latestObservations([
      { observations: { on_the_move_rss: record("2026-12-19T12:00:00Z", "old-rss"),
        on_the_move_directory: record("2026-12-20T12:01:00Z", "fresh-directory") } as unknown as Json },
      { observations: { on_the_move_directory: record("2026-12-20T11:59:00Z", "old-directory") } as unknown as Json },
      { observations: { on_the_move_rss: record("2026-12-20T12:02:00Z", "other-channel") } as unknown as Json },
    ]);
    expect(freshSourceObservations(observations, "on_the_move_directory", now).map(({ contentHash }) => contentHash))
      .toEqual(["fresh-directory"]);
    expect(freshSourceObservations(observations, "on_the_move_rss", now).map(({ contentHash }) => contentHash))
      .toEqual(["other-channel"]);
    expect(freshSourceObservations(observations, "on_the_move_directory", new Date("2026-12-20T12:03:00Z"))).toEqual([]);
  });
  it("finds the published observation when another channel has newer evidence", () => {
    const item = sourceCandidate({ sourceUrl: "https://on-the-move.org/news/test", title: "Test residency", sourceCategories: [] }, {});
    const inbox = [{ observations: {
      on_the_move_rss: { payload: item, fetchedAt: "2026-12-19T12:00:00Z", contentHash: "published" },
      on_the_move_directory: { payload: item, fetchedAt: "2026-12-20T12:00:00Z", contentHash: "newer" },
    } as unknown as Json }];
    expect(latestObservations(inbox)[0].contentHash).toBe("newer");
    expect(latestObservations(inbox, new Map([[item.sourceUrl, "published"]]))[0].channel).toBe("on_the_move_rss");
    expect(latestObservations(inbox, new Map([[item.sourceUrl, "unavailable"]]))[0].contentHash).toBe("newer");
  });
});
