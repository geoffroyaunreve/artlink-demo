"use client";

import { Fragment, useId, useState, type CSSProperties } from "react";
import { ChevronDown, FilePlus2, Plus, Unlink } from "lucide-react";
import type { Locale } from "@/i18n/config";
import { groupLabels, type NewItem } from "@/modules/applications/groups";
import { materialTypes } from "@/modules/applications/reuse";
import { getApplicationProgress } from "@/modules/applications/progress";
import type { ChecklistGroup } from "@/modules/applications/requirements";
import type { ApplicationStep, Attachment, Material } from "@/modules/applications/types";

type ChecklistProps = {
  locale: Locale;
  groups: ChecklistGroup[];
  steps: ApplicationStep[];
  attachments: Attachment[];
  busy: boolean;
  onStep: (itemId: string, value: ApplicationStep["state"] | null) => void;
  onAdd: (item: NewItem) => Promise<boolean> | boolean;
  onRemove: (itemId: string) => void;
  files?: {
    materials: Material[];
    onAttach: (itemId: string, materialId: string) => void;
    onDetach: (itemId: string, materialId: string) => void;
    onRegister: (itemId: string, file: File) => void;
  };
};

export function ApplicationChecklist({ locale, groups, steps, onAdd, ...actions }: ChecklistProps) {
  const en = locale === "en";
  const id = useId();
  const [open, setOpen] = useState<string | undefined>(actions.files ? undefined : groups[0]?.id);
  const [adding, setAdding] = useState(false);
  const { percentage, sections, next, hasItems } = getApplicationProgress(groups, steps, actions.attachments);
  const label = en ? "Preparation progress" : "准备进度";
  const auto = new Set(actions.attachments.filter(link => link.auto).map(link => link.item_id));

  function expand(groupId: string, added = false) {
    setOpen(groupId);
    requestAnimationFrame(() => {
      const panel = document.getElementById(`${id}-${groupId}`);
      const row = added && panel?.querySelector("li:last-child");
      (row || panel)?.scrollIntoView({ block: "nearest" });
    });
  }

  return (
    <div className="mt-8 [overflow-wrap:anywhere]">
      <p className="text-xs font-bold text-zinc-600">{label}</p>
      <div className="mt-1 mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-5xl font-bold tracking-tight tabular-nums" aria-live="polite">{percentage}%</p>
        <button type="button" aria-expanded={adding} disabled={actions.busy} onClick={() => setAdding(!adding)}
          className="inline-flex min-h-11 items-center gap-2 border border-black/35 px-4 text-sm font-semibold hover:border-black">
          <Plus aria-hidden className={adding ? "size-4 rotate-45" : "size-4"} />
          {adding ? en ? "Close form" : "收起表单" : en ? "Add item" : "添加条目"}
        </button>
      </div>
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

      {adding && <AddItemForm locale={locale} busy={actions.busy} initialGroup={open ?? next?.id ?? groups[0].id}
        onCancel={() => setAdding(false)} onAdd={async item => {
          if (await onAdd(item)) {
            setAdding(false);
            expand(item.group_id, true);
          }
        }} />}
      <div className="mt-6 grid border-t border-black/20 sm:grid-cols-[repeat(min(3,var(--groups)),minmax(0,1fr))] lg:grid-cols-[repeat(var(--groups),minmax(0,1fr))]"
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
                  {actions.files && section.items.some(item => item.kind === "file") && (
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

function AddItemForm({ locale, initialGroup, busy, onAdd, onCancel }: {
  locale: Locale;
  initialGroup: string;
  busy: boolean;
  onAdd: (item: NewItem) => void;
  onCancel: () => void;
}) {
  const en = locale === "en";
  const [name, setName] = useState("");
  const [kind, setKind] = useState<NewItem["kind"]>("file");
  const input = "mt-1 block h-11 w-full border border-black/30 bg-white px-3 text-base font-normal";
  return (
    <form className="mt-5 border-y border-black/20 bg-[var(--tone-mist-pale)] p-4" onSubmit={event => {
      event.preventDefault();
      if (!name.trim() || busy) return;
      const group_id = String(new FormData(event.currentTarget).get("group"));
      onAdd({ group_id, kind, label: name.trim() });
    }}>
      <fieldset disabled={busy} className="grid min-w-0 items-end gap-4 text-sm font-semibold sm:grid-cols-2 lg:grid-cols-[12rem_14rem_minmax(0,1fr)_auto]">
        <label>{en ? "Item type" : "条目类型"}
          <select value={kind} onChange={event => setKind(event.target.value === "file" ? "file" : "check")} className={input}>
            <option value="file">{en ? "Material" : "材料"}</option>
            <option value="check">{en ? "Self-check" : "核对事项"}</option>
          </select>
        </label>
        <label>{en ? "Category" : "所属类别"}
          <select name="group" defaultValue={initialGroup} className={input}>
            {Object.entries(groupLabels).map(([id, label]) => <option key={id} value={id}>{label[locale]}</option>)}
          </select>
        </label>
        <label className="min-w-0">{en ? "Item name" : "条目名称"}
          <input required autoFocus maxLength={100} value={name} onChange={event => setName(event.target.value)} className={input}
            placeholder={kind === "file" ? en ? "e.g. Exhibition floor plan" : "如展览平面图"
              : en ? "e.g. Test the video link" : "如检查视频链接能否打开"} />
        </label>
        <div className="flex items-center gap-5">
          <button type="submit" disabled={!name.trim()} className="min-h-11 bg-[var(--color-ink)] px-5 text-white disabled:opacity-45">
            {en ? "Confirm addition" : "确认添加"}
          </button>
          <button type="button" className="min-h-11 hover:underline" onClick={onCancel}>{en ? "Cancel" : "取消"}</button>
        </div>
      </fieldset>
    </form>
  );
}

type RowProps = Omit<ChecklistProps, "groups" | "steps" | "onAdd"> & {
  item: ReturnType<typeof getApplicationProgress>["sections"][number]["items"][number];
};

function ChecklistRow({ locale, item, attachments, files, busy, onStep, onRemove }: RowProps) {
  const en = locale === "en";
  const name = item[locale];
  const links = attachments.filter(link => link.item_id === item.id);
  const available = files?.materials.filter(file => !links.some(link => link.material_id === file.id)) ?? [];
  const toggle = item.excluded ? en ? "Restore" : "恢复" : en ? "Not applicable" : "不适用";

  return (
    <li className="scroll-mt-24 py-3 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-x-6">
        <div className="min-w-0 flex-1 basis-64">
          <label className="inline-flex min-h-11 items-center gap-3 font-semibold">
            <input type="checkbox" checked={item.completed} disabled={busy || item.excluded || item.hasFile}
              className="size-5 shrink-0 accent-black" onChange={event => void onStep(item.id, event.target.checked ? "done" : null)} />
            <span className={item.excluded ? "text-black/50 line-through" : undefined}>{name}</span>
          </label>
          <div className="ml-8 flex flex-wrap gap-x-3 text-xs leading-5 text-zinc-700">
            <span>{item.source === "custom" ? en ? "Added by you" : "自定义"
              : item.source === "explicit" ? en ? "From the call" : "项目要求" : en ? "Suggested" : "常见建议"}</span>
            {item.kind === "check" ? <span>{en ? "Self-check" : "自行核对"}</span>
              : (item.source === "custom" || item.note) && <span>{en ? "Material" : "材料"}</span>}
            {item.note && <span className="basis-full">{item.note[locale]}</span>}
            {item.evidence && <details className="open:basis-full">
              <summary className="cursor-pointer underline underline-offset-4">{en ? "View evidence" : "查看依据"}</summary>
              <p className="mt-1 max-w-3xl text-sm leading-6">{item.evidence}</p>
            </details>}
          </div>
        </div>
        <div className="flex max-w-full flex-wrap items-center gap-x-5 text-sm">
          {files && item.kind === "file" && !item.excluded && <>
            <label className="relative inline-flex min-h-11 cursor-pointer items-center gap-2 font-semibold hover:underline focus-within:outline-2 has-disabled:opacity-50">
              <FilePlus2 className="size-4" aria-hidden />{en ? "Register file" : "登记文件"}
              <input type="file" className="sr-only" disabled={busy} aria-label={en ? `Register ${name}` : `登记 ${name}`}
                onChange={event => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (file) files.onRegister(item.id, file);
                }} />
            </label>
            {!!available.length && <select value="" disabled={busy} className="min-h-11 max-w-40 truncate bg-transparent"
              aria-label={en ? `Choose registered file for ${name}` : `选择已有材料 ${name}`} onChange={event => files.onAttach(item.id, event.target.value)}>
              <option disabled value="">{en ? "Choose registered file" : "选择已有材料"}</option>
              {available.map(file => <option value={file.id} key={file.id}>{file.name}</option>)}
            </select>}
          </>}
          {!item.hasFile && <button type="button" disabled={busy} onClick={() => void onStep(item.id, item.excluded ? null : "excluded")}
            aria-label={`${toggle} ${name}`}
            className="min-h-11 text-zinc-700 hover:underline">
            {toggle}
          </button>}
          {item.source === "custom" && <button type="button" disabled={busy} className="min-h-11 text-red-800 hover:underline"
            aria-label={en ? `Delete item ${name}` : `删除条目 ${name}`} onClick={() => {
              if (!files || window.confirm(en ? `Delete “${name}” from this application? Records in My materials will be kept.`
                : `从这个项目删除「${name}」及其进度？「我的材料」中的记录会保留。`)) onRemove(item.id);
            }}>{en ? "Delete item" : "删除条目"}</button>}
        </div>
      </div>
      {files && links.map(link => {
        const file = files.materials.find(material => material.id === link.material_id);
        if (!file) return null;
        return (
          <div key={file.id} className="ml-8 flex flex-wrap items-center gap-x-5">
            <span className="min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere]">{file.name}</span>
            {link.auto && <span className="text-xs text-zinc-700">{en ? "Reused automatically. Check the call requirements." : "已自动复用，请核对项目要求。"}</span>}
            <button type="button" disabled={busy} aria-label={en ? `Unlink ${file.name}` : `移除关联 ${file.name}`}
              onClick={() => files.onDetach(item.id, file.id)} className="inline-flex min-h-11 items-center gap-2 text-zinc-700 hover:underline">
              <Unlink className="size-4" />{en ? "Unlink" : "移除关联"}
            </button>
          </div>
        );
      })}
    </li>
  );
}
