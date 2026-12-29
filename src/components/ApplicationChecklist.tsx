"use client";

import { Fragment, useId, useState, type CSSProperties } from "react";
import { ChevronDown, FilePlus2, Unlink } from "lucide-react";
import type { Locale } from "@/i18n/config";
import { materialTypes } from "@/modules/applications/reuse";
import { getApplicationProgress } from "@/modules/applications/progress";
import type { ChecklistGroup } from "@/modules/applications/requirements";
import type { ApplicationStep, Attachment, Material } from "@/modules/applications/types";

type ChecklistProps = {
  locale: Locale;
  groups: ChecklistGroup[];
  steps: ApplicationStep[];
  attachments: Attachment[];
  materials: Material[];
  busy: boolean;
  onStep: (itemId: string, value: ApplicationStep["state"] | null) => Promise<void>;
  onAttach: (itemId: string, materialId: string) => Promise<void>;
  onDetach: (itemId: string, materialId: string) => Promise<void>;
  onRegister: (itemId: string, file: File) => Promise<void>;
};

export function ApplicationChecklist({ locale, groups, steps, ...actions }: ChecklistProps) {
  const en = locale === "en";
  const id = useId();
  const [open, setOpen] = useState<string>();
  const { percentage, sections, next, hasItems } = getApplicationProgress(groups, steps, actions.attachments);
  const label = en ? "Preparation progress" : "准备进度";
  const auto = new Set(actions.attachments.filter(link => link.auto).map(link => link.item_id));

  function expand(groupId: string) {
    setOpen(groupId);
    requestAnimationFrame(() => document.getElementById(`${id}-${groupId}`)?.scrollIntoView({ block: "nearest" }));
  }

  return (
    <div className="mt-8">
      <p className="text-xs font-bold text-zinc-600">{label}</p>
      <p className="mt-1 mb-4 text-5xl font-bold tracking-tight tabular-nums" aria-live="polite">{percentage}%</p>
      <div role="progressbar" aria-label={label} aria-valuenow={percentage} className="h-6 bg-black/10">
        <div className="h-full bg-[var(--color-ink)]" style={{ width: `${percentage}%` }} />
      </div>
      <div className="mt-4 flex flex-wrap justify-between gap-x-6 gap-y-2 text-sm leading-6 text-zinc-700">
        {next ? (
          <button type="button" onClick={() => expand(next.id)} className="text-left hover:underline">
            {en ? "Next step" : "下一步"} · <span className="font-semibold">{next[locale]}</span> / {next.next?.[locale]}
          </button>
        ) : hasItems ? (
          <p>{en ? "Preparation complete. Check the official submission instructions." : "材料已备齐，请核对官方提交要求。"}</p>
        ) : <p>{en ? "No applicable items. Expand a category to restore items." : "暂无适用事项，展开类别可恢复。"}</p>}
        <p className="text-xs text-zinc-600">{en ? "Each applicable category counts equally." : "总进度为各适用类别完成比例的平均值。"}</p>
      </div>

      <div className="mt-6 grid border-t border-black/20 sm:grid-cols-[repeat(min(2,var(--groups)),minmax(0,1fr))] lg:grid-cols-[repeat(min(4,var(--groups)),minmax(0,1fr))] xl:grid-cols-[repeat(var(--groups),minmax(0,1fr))]"
        style={{ "--groups": sections.length } as CSSProperties}>
        {sections.map(section => {
          const expanded = open === section.id;
          const panelId = `${id}-${section.id}`;
          const name = section[locale];
          const reused = section.items.filter(item => auto.has(item.id)).length;
          const shared = section.items.filter(item => materialTypes.some(type => type.id === item.id));
          return (
            <Fragment key={section.id}>
              <div className={`relative min-w-0 border-b border-black/20 p-4 sm:border-r sm:last-of-type:border-r-0 ${expanded ? "bg-[var(--color-mist)]" : "hover:bg-[var(--tone-mist-pale)]"}`}>
                <button type="button" aria-expanded={expanded} aria-controls={expanded ? panelId : undefined}
                  onClick={() => expanded ? setOpen(undefined) : expand(section.id)}
                  className="flex w-full items-center justify-between gap-2 text-left text-sm font-semibold after:absolute after:inset-0 focus-visible:after:outline-2">
                  {name}<ChevronDown aria-hidden className={`size-4 shrink-0 ${expanded ? "rotate-180" : ""}`} />
                </button>
                {section.total ? (
                  <>
                    <p className="mt-1 text-xs tabular-nums">{en ? `${section.completed} / ${section.total} steps completed` : `已完成 ${section.completed} / ${section.total} 项`}</p>
                    <div role="progressbar" aria-label={name} aria-valuenow={section.completed} aria-valuemax={section.total} className="mt-4 flex gap-1.5">
                      {section.items.filter(item => !item.excluded).map(item => (
                        <span key={item.id} title={item[locale]} className={`h-1.5 flex-1 ${item.completed ? "bg-[var(--color-ink)]" : "bg-black/15"}`} />
                      ))}
                    </div>
                    <p className="mt-3 text-xs leading-5 text-zinc-700">{section.next?.[locale] ?? (en ? "Complete" : "本类已完成")}</p>
                    {reused > 0 && <p className="mt-1 text-xs font-semibold">{en ? `Auto-reused · ${reused}` : `已自动复用 ${reused} 项`}</p>}
                  </>
                ) : <p className="mt-2 text-xs">{en ? "Excluded from progress" : "全部不适用，不计入进度"}</p>}
              </div>
              {expanded && (
                <section id={panelId} aria-label={name} className="scroll-mt-24 border-b border-black/20 bg-[var(--tone-mist-pale)] px-4 py-5 sm:order-last sm:col-span-full sm:px-6">
                  <h4 className="text-lg font-bold">{name}</h4>
                  {section.items.some(item => item.kind === "file") && (
                    <div className="mt-2 max-w-4xl text-xs leading-5 text-zinc-700">
                      <p>{en ? "Check an item yourself or register a file. Only the file name, size and category sync to your account. The original stays on your device."
                        : "可直接勾选，也可登记文件。只同步文件名、大小和类别，原件留在设备上。"}</p>
                      {shared.length > 0 && <p>{en
                        ? `Registered files for ${shared.map(item => item.en).join(", ")} are reused across applications. Turn this off in My materials.`
                        : `登记的${shared.map(item => item.zh).join("、")}会自动复用到其他项目的同类事项，可在「我的材料」中关闭。`}</p>}
                    </div>
                  )}
                  <ul className="mt-3 divide-y divide-black/15 border-t border-black/15">
                    {section.items.map(item => <ChecklistRow key={item.id} locale={locale} item={item} {...actions} />)}
                  </ul>
                </section>
              )}
            </Fragment>
          );
        })}
      </div>
    </div>
  );
}

type RowProps = Omit<ChecklistProps, "groups" | "steps"> & {
  item: ReturnType<typeof getApplicationProgress>["sections"][number]["items"][number];
};

function ChecklistRow({ locale, item, attachments, materials, busy, onStep, onAttach, onDetach, onRegister }: RowProps) {
  const en = locale === "en";
  const name = item[locale];
  const links = attachments.filter(link => link.item_id === item.id);
  const available = materials.filter(file => !links.some(link => link.material_id === file.id));
  const toggle = item.excluded ? en ? "Restore" : "恢复" : en ? "Not applicable" : "不适用";

  return (
    <li className="py-3 text-sm [overflow-wrap:anywhere]">
      <div className="flex flex-wrap items-start justify-between gap-x-6">
        <div className="min-w-0 flex-1 basis-64">
          <label className="inline-flex min-h-11 items-center gap-3 font-semibold">
            <input type="checkbox" checked={item.completed} disabled={busy || item.excluded || item.hasFile}
              className="size-5 shrink-0 accent-black" onChange={event => void onStep(item.id, event.target.checked ? "done" : null)} />
            <span className={item.excluded ? "text-black/50 line-through" : undefined}>{name}</span>
          </label>
          <div className="ml-8 flex flex-wrap gap-x-3 text-xs leading-5 text-zinc-700">
            <span>{item.source === "explicit" ? en ? "From the call" : "项目要求" : en ? "Suggested" : "常见建议"}</span>
            {item.kind === "check" && <span>{en ? "Self-check" : "自行核对"}</span>}
            {item.evidence && <details className="open:basis-full">
              <summary className="cursor-pointer underline underline-offset-4">{en ? "View evidence" : "查看依据"}</summary>
              <p className="mt-1 max-w-3xl text-sm leading-6">{item.evidence}</p>
            </details>}
          </div>
        </div>
        <div className="flex max-w-full flex-wrap items-center gap-x-5 text-sm">
          {item.kind === "file" && !item.excluded && <>
            <label className="relative inline-flex min-h-11 cursor-pointer items-center gap-2 font-semibold hover:underline focus-within:outline-2 has-disabled:opacity-50">
              <FilePlus2 className="size-4" aria-hidden />{en ? "Register file" : "登记文件"}
              <input type="file" className="sr-only" disabled={busy} aria-label={en ? `Register ${name}` : `登记 ${name}`}
                onChange={event => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (file) void onRegister(item.id, file);
                }} />
            </label>
            {!!available.length && <select value="" disabled={busy} className="min-h-11 max-w-40 truncate bg-transparent"
              aria-label={en ? `Choose registered file for ${name}` : `选择已有材料 ${name}`} onChange={event => void onAttach(item.id, event.target.value)}>
              <option disabled value="">{en ? "Choose registered file" : "选择已有材料"}</option>
              {available.map(file => <option value={file.id} key={file.id}>{file.name}</option>)}
            </select>}
          </>}
          {!item.hasFile && <button type="button" disabled={busy} onClick={() => void onStep(item.id, item.excluded ? null : "excluded")}
            aria-label={`${toggle} ${name}`}
            className="min-h-11 text-zinc-700 hover:underline">
            {toggle}
          </button>}
        </div>
      </div>
      {links.map(link => {
        const file = materials.find(material => material.id === link.material_id);
        if (!file) return null;
        return (
          <div key={file.id} className="ml-8 flex flex-wrap items-center gap-x-5">
            <span className="min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere]">{file.name}</span>
            {link.auto && <span className="text-xs text-zinc-700">{en ? "Reused automatically. Check the call requirements." : "已自动复用，请核对项目要求。"}</span>}
            <button type="button" disabled={busy} aria-label={en ? `Unlink ${file.name}` : `移除关联 ${file.name}`}
              onClick={() => void onDetach(item.id, file.id)} className="inline-flex min-h-11 items-center gap-2 text-zinc-700 hover:underline">
              <Unlink className="size-4" />{en ? "Unlink" : "移除关联"}
            </button>
          </div>
        );
      })}
    </li>
  );
}
