import { describe, expect, it } from "vitest";
import { withCustomItems } from "./groups";
import { getApplicationProgress } from "./progress";
import type { ChecklistGroup } from "./requirements";

function group(id: string, count: number): ChecklistGroup {
  return {
    id, zh: id, en: id,
    items: Array.from({ length: count }, (_, i) => ({
      id: `${id}-${i}`, zh: id, en: id, kind: "file", source: "explicit",
    })),
  };
}

describe("application preparation", () => {
  it("counts personal items in existing and missing groups without changing the catalog checklist", () => {
    const original = [group("portfolio", 2)];
    const items = [
      { group_id: "portfolio", item_id: "custom-proof", kind: "file" as const, label: "折页样稿" },
      { group_id: "visa", item_id: "custom-date", kind: "check" as const, label: "核对护照有效期" },
    ];
    const groups = withCustomItems(original, items);
    const files = [{ item_id: "custom-proof", material_id: "proof" }];
    const steps = [{ item_id: "custom-date", state: "done" as const }];
    expect(getApplicationProgress(groups, steps, files).percentage).toBe(67);
    expect(getApplicationProgress(groups, [{ ...steps[0], state: "excluded" }], files).percentage).toBe(33);
    expect(withCustomItems(original, items)).toEqual(groups);
    expect(original[0].items).toHaveLength(2);
    expect(groups[1].items[0]).toMatchObject({ source: "custom", en: "核对护照有效期" });
  });

  it("uses an equal mean across categories, rounding only after averaging", () => {
    const result = getApplicationProgress([group("visa", 3), group("proposal", 4)], [
      { item_id: "proposal-0", state: "done" },
      { item_id: "proposal-1", state: "done" },
      { item_id: "proposal-2", state: "done" },
    ], [{ item_id: "visa-0", material_id: "passport" }]);
    expect(result.sections[0]).toMatchObject({ completed: 1, total: 3 });
    expect(result.percentage).toBe(54);
    expect(result.next?.next?.id).toBe("visa-1");

    const thirds = getApplicationProgress([group("a", 2), group("b", 6)], [
      { item_id: "a-0", state: "done" }, { item_id: "b-0", state: "done" },
    ], []);
    expect(thirds.percentage).toBe(33);
  });

  it("counts one item once and never infers a content check from a registered file", () => {
    const proposal = group("proposal", 2);
    proposal.items[1].kind = "check";
    const files = [
      { item_id: "proposal-0", material_id: "draft" },
      { item_id: "proposal-0", material_id: "final" },
      { item_id: "proposal-1", material_id: "draft" },
    ];
    const done = [{ item_id: "proposal-0", state: "done" } as const];
    expect(getApplicationProgress([proposal], [], files).percentage).toBe(50);
    expect(getApplicationProgress([proposal], done, files).percentage).toBe(50);
    expect(getApplicationProgress([proposal], done, []).percentage).toBe(50);
    expect(getApplicationProgress([proposal], [], []).percentage).toBe(0);
  });

  it("ignores excluded items and groups but leaves them available for restoration", () => {
    const result = getApplicationProgress([group("proposal", 2), group("visa", 1)], [
      { item_id: "proposal-0", state: "done" },
      { item_id: "proposal-1", state: "excluded" },
      { item_id: "visa-0", state: "excluded" },
    ], []);
    expect(result.percentage).toBe(100);
    expect(result.sections[0]).toMatchObject({ completed: 1, total: 1 });
    expect(result.sections[1].items[0].excluded).toBe(true);
    expect(result.next).toBeUndefined();
    expect(getApplicationProgress([group("visa", 1)], [{ item_id: "visa-0", state: "excluded" }], []))
      .toMatchObject({ percentage: 0, hasItems: false });
  });

  it("does not display 100% while any applicable step is still pending", () => {
    const large = group("images", 201);
    expect(getApplicationProgress([large], large.items.slice(1).map(item => ({ item_id: item.id, state: "done" })), [])
      .percentage).toBe(99);
  });
});
