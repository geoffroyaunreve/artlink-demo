import { describe, expect, it } from "vitest";
import type { OpportunityCatalogRow } from "@/modules/opportunities/mapper";
import { buildChecklist } from "./requirements";

function checklist(fields: Partial<OpportunityCatalogRow> = {}) {
  const row = {
    requirements_zh: [], requirements_en: [], eligibility_zh: [], eligibility_en: [],
    residency_programs: {}, application_languages: [], ...fields,
  } as OpportunityCatalogRow;
  return buildChecklist(row);
}

describe("application materials", () => {
  it("keeps common materials distinct from evidence and omits unmentioned visa papers", () => {
    const groups = checklist();
    expect(groups.map(group => group.id)).toEqual(["profile", "portfolio", "statement", "proposal", "submission"]);
    const items = groups.flatMap(group => group.items);
    expect(items.every(item => item.source === "suggested" && !item.evidence)).toBe(true);
    expect(items.filter(item => item.kind === "file").map(item => item.id)).toEqual(["cv", "portfolio", "artist-statement", "proposal"]);
    expect(groups.find(group => group.id === "proposal")?.items.map(item => item.kind)).toEqual(["file", "check", "check", "check"]);
  });

  it("deduplicates bilingual requirements and preserves limits in their source excerpts", () => {
    const items = checklist({
      requirements_zh: ["个人简历", "250 字以内艺术家陈述", "500 字以内项目计划", "提交 10 张图片及作品清单"],
      requirements_en: ["Curriculum vitae", "Artist statement of up to 250 words", "Project proposal of up to 500 words", "CV"],
    }).flatMap(group => group.items);
    expect(new Set(items.map(item => item.id)).size).toBe(items.length);
    expect(items.find(item => item.id === "proposal")).toMatchObject({ kind: "file", source: "explicit", evidence: "500 字以内项目计划" });
    expect(items.find(item => item.id === "proposal-method")).toMatchObject({ kind: "check", source: "suggested" });
    expect(items.filter(item => item.kind === "file").map(item => item.id)).toEqual(["cv", "portfolio", "captions", "artist-statement", "proposal"]);
  });

  it("recognizes a link and a motivation request but never claims their contents have been reviewed", () => {
    const items = checklist({
      requirements_en: ["Stage 1 requires a portfolio link and motivation of at most three sentences.", "Include the required metaphor."],
      application_languages: ["en"], application_fee_status: "paid",
    }).flatMap(group => group.items);
    expect(items.filter(item => item.kind === "file").map(item => item.id)).toEqual(["portfolio", "motivation"]);
    expect(items.find(item => item.id === "motivation")?.evidence).toContain("three sentences");
    expect(items.filter(item => item.source === "explicit" && item.kind === "check").map(item => item.id)).toEqual(["supplement", "language", "application-fee"]);
    expect(items.find(item => item.id === "portfolio-review")?.kind).toBe("check");
  });

  it("extracts application instructions from descriptions and surrounding sections, ignoring host benefits", () => {
    const items = checklist({
      source_description_en: "Please submit the following materials:\n• 8 images (PDF, max 10 MB)\n• A project proposal with a research method",
      support_details_en: "We can send you an invitation letter. We do not provide a budget.",
      eligibility_zh: ["符合条件的申请人请提交两封推荐信。"],
      cost_details_en: "Applications must include a budget breakdown.",
    }).flatMap(group => group.items);
    expect(items.filter(item => item.kind === "file").map(item => item.id)).toEqual(["portfolio", "proposal", "budget", "references"]);
    expect(items.find(item => item.id === "portfolio")?.evidence).toContain("10 MB");
    expect(items.find(item => item.id === "proposal-method")?.source).toBe("explicit");
    expect(items.some(item => item.id === "application-fee")).toBe(false);
  });

  it("does not misread source links, negative clauses, optional documents or post-selection paperwork", () => {
    const items = checklist({
      requirements_en: [
        "Submit a portfolio (no more than 10 images). No project proposal is required.",
        "CV is optional. Send your headshot upon acceptance. https://example.org/budget.pdf",
        "If you need support regarding a visa, please let us know.",
      ],
      requirements_zh: ["无需推荐信。主办方将为入选者提供邀请函。"],
      source_description_en: "We host portfolio reviews. This programme explores the role of the artist statement.",
    }).flatMap(group => group.items);
    expect(items.filter(item => item.source === "explicit").map(item => item.id)).toEqual(["portfolio"]);
  });

  it("does not restore excluded materials as generic recommendations", () => {
    const items = checklist({ requirements_en: ["No CV or project proposal is required."] }).flatMap(group => group.items);
    expect(items.filter(item => item.kind === "file").map(item => item.id)).toEqual(["portfolio", "artist-statement"]);
    const none = checklist({ requirements_zh: ["无需提交任何材料。"] });
    expect(none.flatMap(group => group.items).some(item => item.kind === "file")).toBe(false);
  });

  it("keeps each explicitly requested travel document separately attachable", () => {
    const visa = checklist({ requirements_zh: ["请提交护照复印件、签证材料和旅行保险证明。"] }).find(group => group.id === "visa");
    expect(visa?.items.map(item => item.id)).toEqual(["passport", "visa", "insurance"]);
    expect(visa?.items.every(item => item.kind === "file" && item.source === "explicit")).toBe(true);
  });

  it("recognizes work examples, referee contacts and requested time on site without assuming a timetable", () => {
    const items = checklist({ requirements_en: [
      "Please provide up to 10 work examples and a list of artistic achievements.",
      "Include your availability and the time needed on site.",
      "Email addresses of 2 professionals (your recommenders will be contacted directly).",
    ] }).flatMap(group => group.items);
    expect(items.filter(item => item.source === "explicit").map(item => item.id))
      .toEqual(["achievements", "portfolio", "referees", "dates", "duration"]);
    expect(items.filter(item => item.kind === "file").map(item => item.id)).toEqual(["portfolio"]);
  });
});
