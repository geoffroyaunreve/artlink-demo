"use client";

import { useState, type FormEvent } from "react";
import { FolderOpen, FolderPlus } from "lucide-react";
import type { Locale } from "@/i18n/config";
import { getBrowserSupabase } from "@/lib/supabase/browser";
import { useAccount } from "./AccountProvider";

export type FavoriteGroup = { id: string; name: string };

type GroupAction =
  | { kind: "create" }
  | { kind: "rename" | "delete"; group: FavoriteGroup };

export function FavoriteGroups({ locale, groups, selected, onSelect }: {
  locale: Locale;
  groups: FavoriteGroup[];
  selected: string;
  onSelect: (id: string) => void;
}) {
  const en = locale === "en";
  const { user, refreshFavorites } = useAccount();
  const current = groups.find(group => group.id === selected);
  const [action, setAction] = useState<GroupAction | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function edit(next: GroupAction | null) {
    setError("");
    setNotice("");
    setAction(next);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!action || !user || busy) return;
    const name = String(new FormData(event.currentTarget).get("name") ?? "").trim();
    if (action.kind !== "delete" && !name) {
      setError(en ? "Enter a group name." : "请输入分组名称。");
      return;
    }
    setError("");
    setBusy(true);
    const table = getBrowserSupabase().from("favorite_groups");
    const query = action.kind === "create"
      ? table.insert({ user_id: user.id, name })
      : (action.kind === "rename" ? table.update({ name }) : table.delete())
        .eq("id", action.group.id).eq("user_id", user.id);
    const { error } = await query.select("id").single();
    setBusy(false);
    if (error) {
      if (error.code === "23505") setError(en ? "A group already has that name." : "已有同名分组，请换一个名称。");
      else if (error.code === "23514") setError(en ? "Choose a different group name." : "该名称不可用，请换一个名称。");
      else setError(en ? "Could not update groups. Try again." : "分组更新失败，请重试。");
      return;
    }
    if (action.kind === "create") {
      onSelect("all");
      setNotice(en ? `Created “${name}”.` : `已创建「${name}」。`);
    }
    if (action.kind === "delete") onSelect("default");
    setAction(null);
    refreshFavorites();
  }

  return (
    <div className="border-b border-black/20 py-2 text-sm">
      <div className="flex flex-wrap items-center gap-x-5">
        <label className="flex min-h-11 min-w-0 max-w-full items-center gap-2 font-semibold">
          <FolderOpen className="size-4 shrink-0" aria-hidden="true" />
          <select
            aria-label={en ? "View group" : "查看分组"}
            className="min-h-11 min-w-0 max-w-64 truncate bg-transparent"
            value={selected}
            disabled={!!action}
            onChange={event => { setNotice(""); onSelect(event.target.value); }}
          >
            <option value="all">{en ? "All saved" : "全部收藏"}</option>
            <option value="default">{en ? "Default group" : "默认分组"}</option>
            {groups.map(group => <option key={group.id} value={group.id}>{group.name}</option>)}
          </select>
        </label>
        {!action && <>
          <button type="button" onClick={() => edit({ kind: "create" })} className="inline-flex min-h-11 items-center gap-2 font-semibold hover:underline">
            <FolderPlus className="size-4" aria-hidden="true" />{en ? "New group" : "新建分组"}
          </button>
          {current && <>
            <button type="button" className="min-h-11 hover:underline" onClick={() => edit({ kind: "rename", group: current })}>
              {en ? "Rename" : "重命名"}
            </button>
            <button type="button" className="min-h-11 text-red-800 hover:underline" onClick={() => edit({ kind: "delete", group: current })}>
              {en ? "Delete group" : "删除分组"}
            </button>
          </>}
        </>}
      </div>
      {action && <form onSubmit={submit} className="flex flex-wrap items-center gap-3 pb-3">
        {action.kind === "delete" ? (
          <p className="leading-6 [overflow-wrap:anywhere]">
            {en ? `Delete “${action.group.name}”? Its residencies will move to the default group.` : `删除「${action.group.name}」？组内项目将移回默认分组。`}
          </p>
        ) : (
          <input
            autoFocus required name="name" maxLength={40} disabled={busy}
            aria-label={en ? "Group name" : "分组名称"} placeholder={en ? "Group name" : "分组名称"}
            defaultValue={action.kind === "rename" ? action.group.name : ""}
            className="min-h-11 w-full border border-black/40 px-3 text-base sm:w-72"
          />
        )}
        <button disabled={busy} className="min-h-11 bg-[var(--color-ink)] px-4 font-semibold text-white hover:bg-black/80 disabled:opacity-60">
          {action.kind === "create" ? en ? "Create group" : "创建分组"
            : action.kind === "rename" ? en ? "Save name" : "保存名称"
            : en ? "Confirm deletion" : "确认删除"}
        </button>
        <button type="button" disabled={busy} onClick={() => edit(null)} className="min-h-11 px-2 hover:underline">
          {en ? "Cancel" : "取消"}
        </button>
        {error && <p role="alert" className="text-red-800">{error}</p>}
      </form>}
      {notice && <p role="status" className="pb-2 text-black/70 [overflow-wrap:anywhere]">{notice}</p>}
    </div>
  );
}
