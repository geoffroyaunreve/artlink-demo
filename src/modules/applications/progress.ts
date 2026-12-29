import type { ChecklistGroup } from "./requirements";
import type { ApplicationStep, Attachment } from "./types";

export function getApplicationProgress(groups: ChecklistGroup[], steps: ApplicationStep[], attachments: Attachment[]) {
  const states = new Map(steps.map(step => [step.item_id, step.state]));
  const linked = new Set(attachments.map(file => file.item_id));
  const sections = groups.map(group => {
    const items = group.items.map(item => {
      const state = states.get(item.id);
      const hasFile = item.kind === "file" && linked.has(item.id);
      return { ...item, hasFile, excluded: !hasFile && state === "excluded", completed: hasFile || state === "done" };
    });
    const included = items.filter(item => !item.excluded);
    const completed = included.filter(item => item.completed).length;
    const next = included.find(item => !item.completed);
    return { ...group, items, completed, total: included.length, next };
  });

  // Each applicable group has equal weight. Only round the final percentage.
  const active = sections.filter(group => group.total > 0);
  const next = active.find(group => group.next);
  const sum = active.reduce((value, group) => value + group.completed / group.total, 0);
  const percentage = active.length ? Math.min(next ? 99 : 100, Math.round(100 * sum / active.length)) : 0;
  return { sections, percentage, next, hasItems: active.length > 0 };
}
