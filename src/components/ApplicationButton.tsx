"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ClipboardList, X } from "lucide-react";
import { localizeHref, type Locale } from "@/i18n/config";
import { accountConfigured, getBrowserSupabase } from "@/lib/supabase/browser";
import { AccountForm } from "./AccountForm";
import { useAccount } from "./AccountProvider";

export function ApplicationButton({ slug, locale }: { slug: string; locale: Locale }) {
  const en = locale === "en";
  const { user } = useAccount();
  const userId = user?.id;
  const [prompt, setPrompt] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [existing, setExisting] = useState<string>();
  const router = useRouter();
  const url = localizeHref(`/applications#${slug}`, locale);

  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    void getBrowserSupabase().from("applications").select("id").eq("user_id", userId)
      .eq("opportunity_slug", slug).abortSignal(controller.signal).maybeSingle().then(({ data }) => {
        if (!controller.signal.aborted) setExisting(data ? userId + slug : undefined);
      });
    return () => controller.abort();
  }, [slug, userId]);

  async function add(owner: string) {
    setPrompt(false);
    setFailed(false);
    setBusy(true);
    const { error } = await getBrowserSupabase().from("applications")
      .upsert({ user_id: owner, opportunity_slug: slug }, { onConflict: "user_id,opportunity_slug", ignoreDuplicates: true });
    setBusy(false);
    if (error) return setFailed(true);
    setExisting(owner + slug);
    router.push(url);
  }

  if (!accountConfigured) return null;
  const added = userId && existing === userId + slug;
  return (
    <>
      <button type="button" className="inline-flex min-h-11 items-center gap-2 border border-black/35 px-5 py-3 text-sm font-semibold hover:border-black disabled:opacity-60"
        disabled={user === undefined || busy} onClick={() => {
          if (!userId) setPrompt(true);
          else if (added) router.push(url);
          else void add(userId);
        }}>
        <ClipboardList className="size-4" />{added ? en ? "View application" : "查看申请清单" : en ? "Add to applications" : "加入申请清单"}
      </button>
      {failed && <p role="alert" className="basis-full text-sm text-red-800">{en ? "Could not add this residency. Check the deadline and try again." : "加入失败，请确认项目仍在征集并稍后重试。"}</p>}
      {prompt && <dialog ref={node => { if (node && !node.open) node.showModal(); }} onClose={() => setPrompt(false)}
        aria-label={en ? "Sign in to add" : "登录后加入清单"}
        className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md bg-[var(--color-paper)] p-6 backdrop:bg-black/45 sm:p-9">
        <div className="mb-4 flex items-center justify-between border-b border-black/20 pb-4">
          {en ? "Add to applications" : "加入申请清单"}
          <button type="button" className="grid size-11 place-items-center" onClick={() => setPrompt(false)} aria-label={en ? "Close" : "关闭"}><X className="size-5" /></button>
        </div>
        {userId ? <button type="button" onClick={() => void add(userId)}>{en ? "Add to applications" : "加入申请清单"}</button>
          : <AccountForm locale={locale} onAuthenticated={add} />}
      </dialog>}
    </>
  );
}
