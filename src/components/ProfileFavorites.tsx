"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Folder, NotebookPen, Star } from "lucide-react";
import Link from "@/components/NavigationLink";
import { useAccount } from "@/components/AccountProvider";
import { FavoriteButton } from "@/components/FavoriteButton";
import { ResidencyArtwork } from "@/components/ResidencyArtwork";
import { localizeHref, type Locale } from "@/i18n/config";
import { getBrowserSupabase } from "@/lib/supabase/browser";
import type { SavedEntry } from "@/lib/favorites";
import { DeadlineReminder, DueReminderBanner } from "./DeadlineReminder";
import { FavoriteGroups, type FavoriteGroup } from "./FavoriteGroups";
import { useSavedItems, type SavedItem } from "./useSavedItems";

export function ProfileFavorites({ locale }: { locale: Locale }) {
  const en = locale === "en";
  const { user, savedDetails, favoritesError, refreshFavorites } = useAccount();
  const userId = user?.id;
  const { items } = useSavedItems(locale);
  const [groups, setGroups] = useState<FavoriteGroup[]>();
  const [groupsFailed, setGroupsFailed] = useState(false);
  const [selected, setSelected] = useState("all");
  const [drafts, setDrafts] = useState(new Map<string, string>());
  const [byDeadline, setByDeadline] = useState(true);

  useEffect(() => {
    if (!userId || !savedDetails) return;
    const controller = new AbortController();
    void getBrowserSupabase().from("favorite_groups")
      .select("id,name").eq("user_id", userId).order("created_at").abortSignal(controller.signal)
      .then(({ data, error }) => {
        if (controller.signal.aborted) return;
        setGroupsFailed(!!error);
        if (data) setGroups(data);
      });
    return () => controller.abort();
  }, [userId, savedDetails]);

  function editDraft(slug: string, text?: string) {
    setDrafts(previous => {
      const next = new Map(previous);
      if (text === undefined) next.delete(slug);
      else next.set(slug, text);
      return next;
    });
  }

  const active = selected === "default" || groups?.some(group => group.id === selected) ? selected : "all";
  const bySlug = new Map(items?.map(item => [item.slug, item]));
  const rows = savedDetails?.filter(entry => active === "all" || active === (entry.group_id ?? "default"))
    .map(entry => ({ entry, slug: entry.opportunity_slug, item: bySlug.get(entry.opportunity_slug) })) ?? [];
  if (byDeadline) {
    function sortKey(item?: SavedItem) {
      if (!item) return Infinity;
      if (item.status === "closed") return Number.MAX_SAFE_INTEGER;
      return item.conservativeCloseAt ? Date.parse(item.conservativeCloseAt) : Number.MAX_SAFE_INTEGER - 1;
    }
    rows.sort((a, b) => sortKey(a.item) - sortKey(b.item));
  }

  return (
    <section className="editorial-band-inner !pt-10 lg:!pt-14">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/30 pb-5">
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
          {en ? "Saved residencies" : "我的收藏"}
          {savedDetails && <span className="ml-3 text-xl font-normal tabular-nums text-black/60">{rows.length}</span>}
        </h2>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          {rows.length > 1 && <select
            className="min-h-11 bg-transparent text-sm"
            aria-label={en ? "Sort saved residencies" : "收藏排序"}
            value={byDeadline ? "deadline" : "recent"} onChange={event => setByDeadline(event.target.value === "deadline")}
          >
            <option value="deadline">{en ? "Deadline first" : "截止日期优先"}</option>
            <option value="recent">{en ? "Recently saved" : "最近收藏"}</option>
          </select>}
          <Link className="text-arrow-action" href={localizeHref("/opportunities", locale)}>
            {en ? "Browse residencies" : "浏览驻留机会"}<ArrowRight />
          </Link>
        </div>
      </div>
      {savedDetails && items && <DueReminderBanner items={items} locale={locale} />}
      {groups && <FavoriteGroups locale={locale} groups={groups} selected={active} onSelect={setSelected} />}
      {groupsFailed && <p className="py-3 text-sm text-red-800" role="alert">
        {en ? "Could not load groups." : "分组加载失败。"}
        <button type="button" className="ml-2 underline" onClick={refreshFavorites}>{en ? "Retry" : "重试"}</button>
      </p>}
      {favoritesError || items === null ? (
        <p role="alert" className="py-8">
          {en ? "Could not load saved residencies." : "收藏加载失败。"}
          <button type="button" className="ml-2 underline" onClick={refreshFavorites}>{en ? "Retry" : "重试"}</button>
        </p>
      ) : !savedDetails || (savedDetails.length > 0 && !items) ? (
        <p role="status" className="py-8">{en ? "Loading saved residencies…" : "正在读取收藏…"}</p>
      ) : !savedDetails.length ? (
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <Star className="mb-2 size-10 fill-[var(--color-clay)] stroke-[1.25]" aria-hidden="true" />
          <h3 className="text-xl font-semibold">{en ? "No saved residencies yet" : "还没有收藏项目"}</h3>
          <p className="text-sm leading-6 text-black/65">{en ? "Select the star on a residency to see its deadline here." : "点击项目上的星标，就能在这里查看申请截止日期。"}</p>
        </div>
      ) : !rows.length ? (
        <div className="py-16 text-center">
          <h3 className="text-xl font-semibold">{en ? "No residencies in this group" : "这个分组还没有项目"}</h3>
          <p className="mt-3 text-sm leading-6 text-black/65">
            {en ? "Go to All saved and use the folder menu on a residency to move it here." : "在「全部收藏」中，使用项目下方的分组菜单将它移到这里。"}
          </p>
        </div>
      ) : rows.map(({ entry, slug, item }) => (
        <article key={slug} className="border-b border-black/20 py-5">
          <div className="flex items-center gap-3 sm:gap-6">
            {item ? <Link href={localizeHref(`/opportunities/${slug}`, locale)} className="group grid min-w-0 flex-1 grid-cols-[4rem_minmax(0,1fr)] items-center gap-x-4 gap-y-2 sm:grid-cols-[7rem_minmax(0,1fr)_28%] sm:gap-6">
              <div className="row-span-2 aspect-square sm:row-span-1 sm:aspect-[4/3]">
                <ResidencyArtwork slug={slug} categoryCode={item.category.code} categoryLabel={item.category.label} className="[&>p]:hidden" />
              </div>
              <div className="[overflow-wrap:anywhere]">
                <h3 className="font-semibold group-hover:underline sm:text-xl">{item.title}</h3>
                <p className="mt-1 text-sm text-black/65">{item.location}</p>
              </div>
              <div className="text-sm leading-6 [overflow-wrap:anywhere]">
                <p className={item.status === "closing" ? "font-bold text-red-800" : "font-semibold"}>{item.statusLabel}</p>
                <p className="tabular-nums text-black/70">{item.deadlineDisplay}</p>
              </div>
            </Link> : <div className="min-w-0 flex-1">
              <p>{en ? "No longer listed" : "项目已下架"}</p>
              <p className="text-sm text-black/65 [overflow-wrap:anywhere]">{slug}</p>
            </div>}
            <FavoriteButton slug={slug} title={item?.title ?? slug} locale={locale} />
          </div>
          <FavoriteDetails locale={locale} entry={entry} item={item} groups={groups}
            draft={drafts.get(slug)} onEdit={text => editDraft(slug, text)} />
        </article>
      ))}
    </section>
  );
}

function FavoriteDetails({ locale, entry, item, groups, draft, onEdit }: {
  locale: Locale;
  entry: SavedEntry;
  item?: SavedItem;
  groups?: FavoriteGroup[];
  draft?: string;
  onEdit: (text?: string) => void;
}) {
  const en = locale === "en";
  const { user, refreshFavorites } = useAccount();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function update(values: { group_id: string | null } | { note: string }) {
    if (!user || busy) return;
    setBusy(true);
    setFailed(false);
    const { error } = await getBrowserSupabase().from("saved_opportunities").update(values)
      .eq("user_id", user.id).eq("opportunity_slug", entry.opportunity_slug)
      .select("opportunity_slug").single();
    setBusy(false);
    if (error) return setFailed(true);
    if ("note" in values) onEdit();
    refreshFavorites();
  }

  return (
    <div className="mt-2 text-sm sm:ml-[8.5rem]">
      <div className="flex flex-wrap items-center gap-x-5">
        {groups && <label className="flex min-h-11 min-w-0 max-w-full items-center gap-2">
          <Folder className="size-4 shrink-0" aria-hidden="true" />
          <select
            aria-label={en ? "Move to group" : "移动到分组"}
            className="min-h-11 min-w-0 max-w-48 truncate bg-transparent"
            value={entry.group_id ?? ""}
            disabled={busy}
            onChange={event => void update({ group_id: event.target.value || null })}
          >
            <option value="">{en ? "Default group" : "默认分组"}</option>
            {groups.map(group => <option key={group.id} value={group.id}>{group.name}</option>)}
          </select>
        </label>}
        {draft === undefined && <button type="button" disabled={busy} onClick={() => onEdit(entry.note)}
          className="inline-flex min-h-11 items-center gap-2 hover:underline">
          <NotebookPen className="size-4" aria-hidden="true" />
          {entry.note ? en ? "Edit note" : "编辑备注" : en ? "Add note" : "添加备注"}
        </button>}
        <DeadlineReminder locale={locale} entry={entry} item={item} />
      </div>
      {draft !== undefined ? (
        <form className="mt-2 max-w-2xl" onSubmit={event => { event.preventDefault(); void update({ note: draft.trim() }); }}>
          <textarea
            autoFocus maxLength={2000} rows={3} disabled={busy}
            aria-label={en ? "Residency note" : "项目备注"}
            placeholder={en ? "Write a private note…" : "写下仅自己可见的备注…"}
            className="block w-full border border-black/35 px-3 py-2 text-base"
            value={draft} onChange={event => onEdit(event.target.value)}
          />
          <div className="mt-2 flex flex-wrap items-center gap-x-5">
            <button disabled={busy} className="min-h-11 bg-[var(--color-ink)] px-4 font-semibold text-white hover:bg-black/80 disabled:opacity-60">
              {en ? "Save note" : "保存备注"}
            </button>
            <button type="button" disabled={busy} onClick={() => onEdit()} className="min-h-11 hover:underline">
              {en ? "Cancel" : "取消"}
            </button>
            {draft && <button type="button" disabled={busy} onClick={() => onEdit("")} className="min-h-11 text-red-800 hover:underline">
              {en ? "Clear note" : "清除备注"}
            </button>}
            <span className="ml-auto text-xs tabular-nums text-black/60">{draft.length}/2000</span>
          </div>
        </form>
      ) : entry.note && <p className="mt-1 max-w-2xl border-l-2 border-[var(--color-clay)] pl-3 leading-6 whitespace-pre-wrap [overflow-wrap:anywhere]">{entry.note}</p>}
      {failed && <p role="alert" className="mt-2 text-red-800">{en ? "Changes were not saved. Try again." : "修改未保存，请重试。"}</p>}
    </div>
  );
}
