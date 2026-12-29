"use client";

import { useState } from "react";
import { Star, X } from "lucide-react";
import { useAccount } from "./AccountProvider";
import { AccountForm } from "./AccountForm";
import { setFavorite } from "@/lib/favorites";
import { accountConfigured } from "@/lib/supabase/browser";
import { cn } from "@/lib/utils";
import type { Locale } from "@/i18n/config";

type FavoriteButtonProps = {
  slug: string;
  title: string;
  className?: string;
  locale: Locale;
};

export function FavoriteButton({ slug, title, className, locale }: FavoriteButtonProps) {
  const { user, savedDetails, favoritesError, refreshFavorites } = useAccount();
  const [prompt, setPrompt] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const en = locale === "en";
  const entry = savedDetails?.find(row => row.opportunity_slug === slug);
  const saved = Boolean(entry);
  const label = en ? saved ? "Remove from saved" : "Save residency" : saved ? "取消收藏" : "收藏";
  const loading = user === undefined || (user && !savedDetails && !favoritesError);
  const retry = en ? "Reload saved residencies" : "重新读取收藏";

  async function change(userId: string, save: boolean) {
    if (!save && (entry?.note || entry?.reminder_days) && !window.confirm(en
      ? "Removing this residency will also delete its note and reminder. Continue?"
      : "取消收藏会同时删除这个项目的备注和站内提醒，确定继续吗？")) return;
    setPrompt(false);
    setBusy(true);
    setFailed(false);
    try {
      await setFavorite(userId, slug, save);
      refreshFavorites();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  if (!accountConfigured) return null;
  return (
    <div className={cn("relative shrink-0", className)}>
      <button
        type="button"
        aria-label={favoritesError ? retry : en ? saved ? `Remove ${title} from saved residencies` : `Save ${title}` : `${label} ${title}`}
        aria-pressed={saved}
        title={favoritesError ? retry : label}
        disabled={busy || Boolean(loading)}
        onClick={() => {
          if (!user) setPrompt(true);
          else if (favoritesError) { setRetrying(true); refreshFavorites(); }
          else void change(user.id, !saved);
        }}
        className={cn(
          "grid size-11 place-items-center rounded-full border border-black/15 transition-colors disabled:opacity-60",
          saved ? "bg-[var(--color-ink)] text-[var(--color-paper)] hover:bg-black/80" : "bg-white text-[var(--color-ink)] hover:bg-[var(--color-paper)]",
        )}
      >
        <Star className={cn("size-5", saved && "fill-current")} aria-hidden="true" />
      </button>
      {(failed || (retrying && favoritesError)) && <p role="alert" className="absolute top-full right-0 z-10 mt-1 w-32 bg-white p-2 text-xs text-red-800">
        {en ? "Could not sync. Tap the star to retry." : "同步失败，点星标重试。"}
      </p>}
      {prompt && <dialog
        ref={dialog => { if (dialog && !dialog.open) dialog.showModal(); }}
        onClose={() => setPrompt(false)}
        aria-label={en ? "Sign in to save" : "登录后收藏"}
        className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md bg-[var(--color-paper)] p-6 text-[var(--color-ink)] backdrop:bg-black/45 sm:p-9"
      >
        <div className="mb-6 flex items-start justify-between gap-3 border-b border-black/20 pb-4">
          <p className="text-sm leading-6 [overflow-wrap:anywhere]">
            {en ? "Sign in to save" : "登录后收藏"}
            <strong className="mt-1 line-clamp-2">{title}</strong>
          </p>
          <button type="button" onClick={() => setPrompt(false)} aria-label={en ? "Close" : "关闭"} className="grid size-11 shrink-0 place-items-center">
            <X className="size-5" />
          </button>
        </div>
        {user ? <button type="button" className="min-h-12 w-full bg-[var(--color-ink)] text-white" onClick={() => void change(user.id, true)}>
          {en ? "Save residency" : "收藏项目"}
        </button> : <AccountForm locale={locale} onAuthenticated={id => void change(id, true)} />}
      </dialog>}
    </div>
  );
}
