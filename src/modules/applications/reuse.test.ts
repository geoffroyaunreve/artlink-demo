import { describe, expect, it } from "vitest";
import { materialRecord } from "./materials";
import { resolveAttachments } from "./reuse";
import type { ChecklistGroup } from "./requirements";
import type { Material } from "./types";

const groups: ChecklistGroup[] = [{
  id: "proposal", zh: "项目计划", en: "Proposal", items: [
    { id: "proposal", kind: "file", zh: "项目计划书", en: "Proposal", source: "explicit" },
    { id: "proposal-method", kind: "check", zh: "研究方法", en: "Methods", source: "suggested" },
  ],
}];
const files: Material[] = ["recent", "old"].map(id => ({
  id, name: id, size: 1024, category: "proposal", reusable: true, created_at: "2027-01-01",
}));

describe("material records", () => {
  it("uses the selected checklist item or a single matching filename tag and never copies file contents", () => {
    const file = { name: "通用作品集.pdf", size: 42, content: "private", path: "/local" };
    expect(materialRecord(file)).toEqual({ name: file.name, size: 42, category: "portfolio", reusable: true });
    expect(materialRecord(file, "cv").category).toBe("cv");
    expect(materialRecord(file, "form").reusable).toBe(false);
    expect(materialRecord({ name: "artist_statement.2027.txt", size: 28 }).category).toBe("artist-statement");
    expect(materialRecord({ name: "Passport+Visa.zip", size: 400 }).category).toBeNull();
    expect(materialRecord({ name: "my-长期项目计划书.docx", size: 300 }).category).toBe("proposal");
    expect(materialRecord({ name: "签证材料.png", size: 18 }).category).toBe("visa");
    expect(materialRecord({ name: "Draft.pdf", size: 80 }).reusable).toBe(false);
    expect(() => materialRecord({ name: "CV.pdf", size: 0 })).toThrow("invalid-file");
  });

  it("reuses just the latest eligible record for the document, leaving the method unchecked", () => {
    expect(resolveAttachments(groups, [], [], files)).toEqual([{ item_id: "proposal", material_id: "recent", auto: true }]);
    expect(resolveAttachments(groups, [], [], files.map(file => ({ ...file, reusable: false })))).toEqual([]);
    expect(resolveAttachments(groups, [], [], files.map(file => ({ ...file, category: "visa" })))).toEqual([]);
  });

  it("honors an explicit link, an unlink, an exclusion or a manual tick in this project", () => {
    const selected = { item_id: "proposal", material_id: "old" };
    expect(resolveAttachments(groups, [], [{ ...selected, linked: true }], files)).toEqual([selected]);
    expect(resolveAttachments(groups, [], [{ ...selected, linked: false }], files)).toEqual([]);
    for (const state of ["excluded", "done"] as const) {
      expect(resolveAttachments(groups, [{ item_id: "proposal", state }], [], files)).toEqual([]);
    }
  });
});
