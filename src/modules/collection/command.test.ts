import { describe, expect, it, vi } from "vitest";
import { assertProductionTarget, createCollectionClient, parseCollectionArguments } from "../../../scripts/collect";

const projectRef = "wamdlqdxfvmgmnikbowc";

describe("collection command targets", () => {
  it("defaults to a preview of all registered entrances", () => {
    expect(parseCollectionArguments([])).toEqual({
      sources: ["on_the_move_rss", "on_the_move_directory", "artist_communities", "transartists", "nyfa",
        "artist_communities_ongoing", "res_artis", "artconnect", "artrabbit", "artquest", "air_j", "china_residencies", "creative_west", "residency_unlimited", "e_flux", "culture360", "banff_centre", "hiap", "tokas", "kyoto_art_center", "artistcalls"], target: "preview", projectRef: undefined,
    });
    expect(parseCollectionArguments(["--source", "on_the_move_directory", "--local"]).target).toBe("local");
  });

  it("requires an explicit production target and project", () => {
    expect(parseCollectionArguments(["--production", "--project-ref", projectRef]).target).toBe("production");
    for (const args of [
      ["--production"], ["--production", "--project-ref", "invalid"],
      ["--local", "--production", "--project-ref", projectRef],
      ["--dry-run", "--production", "--project-ref", projectRef],
      ["--project-ref", projectRef], ["--source"], ["--source", "unknown"], ["--unknown"],
    ]) expect(() => parseCollectionArguments(args)).toThrow();
  });

  it("rejects mismatched, local or credential-bearing production URLs", () => {
    expect(() => assertProductionTarget(projectRef, `https://${projectRef}.supabase.co`)).not.toThrow();
    for (const url of [
      "http://127.0.0.1:54321", "https://another-project.supabase.co",
      `https://${projectRef}.supabase.co.evil.example`, `https://user@${projectRef}.supabase.co`,
      `https://${projectRef}.supabase.co/rest/v1`, `https://${projectRef}.supabase.co?target=other`,
    ]) expect(() => assertProductionTarget(projectRef, url)).toThrow();
  });

  it("uses a matching explicitly configured project on GitHub Actions", () => {
    vi.stubEnv("GITHUB_ACTIONS", "true");
    vi.stubEnv("SUPABASE_PROJECT_REF", "anotherprojecttarget");
    vi.stubEnv("SUPABASE_URL", `https://${projectRef}.supabase.co`);
    vi.stubEnv("SUPABASE_SECRET_KEY", "test-secret");
    try {
      expect(() => createCollectionClient("production", projectRef)).toThrow("matching Supabase project ref");
      vi.stubEnv("SUPABASE_PROJECT_REF", projectRef);
      expect(createCollectionClient("production", projectRef)).toBeDefined();
      vi.stubEnv("SUPABASE_URL", "http://127.0.0.1:54321");
      expect(() => createCollectionClient("production", projectRef)).toThrow("Production URL");
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
