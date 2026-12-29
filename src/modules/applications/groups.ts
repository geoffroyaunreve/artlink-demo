import type { ChecklistGroup, ChecklistItem } from "./requirements";

export const groupLabels = {
  profile: { zh: "个人资料", en: "Artist information" },
  portfolio: { zh: "作品集", en: "Portfolio" },
  statement: { zh: "陈述与动机", en: "Statements" },
  proposal: { zh: "项目计划", en: "Project proposal" },
  references: { zh: "推荐材料", en: "References" },
  visa: { zh: "签证材料", en: "Visa documents" },
  submission: { zh: "申请与核对", en: "Application checks" },
};

export type NewItem = { group_id: string; kind: ChecklistItem["kind"]; label: string };

export function withCustomItems(groups: ChecklistGroup[], rows: (NewItem & { item_id: string })[]) {
  if (!rows.length) return groups;
  const merged = groups.map(group => ({ ...group, items: [...group.items] }));
  for (const [id, labels] of Object.entries(groupLabels)) {
    const items = rows.filter(row => row.group_id === id);
    if (!items.length) continue;
    let group = merged.find(group => group.id === id);
    if (!group) {
      group = { id, ...labels, items: [] };
      merged.push(group);
    }
    for (const { item_id, label, kind } of items) {
      group.items.push({ id: item_id, kind, zh: label, en: label, source: "custom" });
    }
  }
  return merged;
}
