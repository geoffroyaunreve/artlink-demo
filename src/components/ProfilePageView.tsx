"use client";

import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import Image from "next/image";
import { LogOut, Pencil, Upload } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { AccountForm } from "@/components/AccountForm";
import { AccountProvider, useAccount } from "@/components/AccountProvider";
import { ProfileFavorites } from "@/components/ProfileFavorites";
import { accountConfigured, getBrowserSupabase } from "@/lib/supabase/browser";
import type { Database } from "@/lib/supabase/database.types";
import type { Locale } from "@/i18n/config";
import { AccountSettings } from "./AccountSettings";
import { ProfileArtwork } from "./ProfileArtwork";
import { Reminders } from "./DeadlineReminder";
import { ResidencyPreferences } from "./ResidencyPreferences";
import { prepareAvatar } from "@/lib/avatar";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];

function subscribeToHash(change: () => void) {
  window.addEventListener("hashchange", change);
  return () => window.removeEventListener("hashchange", change);
}

function ProfileSections({ user, locale }: { user: User; locale: Locale }) {
  const en = locale === "en";
  const hash = useSyncExternalStore(subscribeToHash, () => location.hash, () => "");
  const sections = [
    ["#saved", en ? "Saved" : "我的收藏"],
    ["#reminders", en ? "Reminders" : "截止提醒"],
    ["#preferences", en ? "Preferences" : "驻留偏好"],
    ["#settings", en ? "Settings" : "账号设置"],
  ];
  const current = sections.some(([href]) => href === hash) ? hash : "#saved";
  return (
    <>
      <nav aria-label={en ? "Profile sections" : "个人主页导航"} className="border-b border-black/20 bg-[var(--color-clay)]">
        <div className="editorial-band-inner flex flex-wrap justify-between !py-0 text-sm font-semibold max-[374px]:text-xs sm:justify-start sm:gap-x-10 sm:text-base">
          {sections.map(([href, label]) => (
            <a key={href} href={href} aria-current={current === href ? "page" : undefined}
              className="flex min-h-12 items-center border-b-[3px] border-transparent text-black/65 hover:text-black aria-[current=page]:border-black aria-[current=page]:text-black">
              {label}
            </a>
          ))}
        </div>
      </nav>
      {current === "#preferences" ? <ResidencyPreferences user={user} locale={locale} />
        : current === "#settings" ? <AccountSettings user={user} locale={locale} />
        : current === "#reminders" ? <Reminders locale={locale} />
        : <ProfileFavorites locale={locale} />}
    </>
  );
}

export function ProfilePageView({ locale }: { locale: Locale }) {
  return <AccountProvider><Profile locale={locale} /></AccountProvider>;
}

function Profile({ locale }: { locale: Locale }) {
  const en = locale === "en";
  const { user, recovering } = useAccount();

  if (user && !recovering) {
    return (
      <div key={user.id}>
        <ProfileDetails user={user} locale={locale} />
        <ProfileSections user={user} locale={locale} />
      </div>
    );
  }

  return (
    <div className="grid min-h-[calc(100svh-73px)] grid-rows-[auto_1fr] bg-[var(--color-paper)] md:grid-cols-2 md:grid-rows-1">
      <section className="relative flex flex-col justify-between overflow-hidden border-b border-black/20 bg-[var(--color-clay)] md:border-r md:border-b-0">
        <div className="z-10 w-[57%] py-9 pl-5 sm:w-[62%] sm:pl-10 md:w-full md:px-12 md:pt-12 md:pb-6 lg:px-16 lg:pt-16 xl:px-20 xl:pt-20">
          <h1 className="text-4xl font-bold tracking-tight whitespace-nowrap max-[360px]:text-3xl sm:text-5xl lg:text-6xl">{en ? "My profile" : "个人主页"}</h1>
          <p className="mt-4 max-w-md text-sm leading-6 text-balance text-black/75 md:text-lg md:leading-8">
            {en ? "Save residencies and check their deadlines on any device." : "在不同设备上管理收藏，查看申请截止日期。"}
          </p>
        </div>
        <div className="absolute -right-[3%] -bottom-[12%] w-[43%] max-w-48 overflow-hidden rounded-full md:static md:mx-auto md:mb-12 md:w-[65%] md:max-w-[26rem]">
          <ProfileArtwork />
        </div>
      </section>
      <section className="flex justify-center px-6 pt-10 pb-14 sm:px-10 md:items-center md:py-16">
        <div className="w-full max-w-[25rem]">
          {!accountConfigured ? <p role="alert">{en ? "Account services are unavailable." : "账号服务暂不可用。"}</p>
            : user === undefined ? <p role="status">{en ? "Loading profile…" : "正在读取账号…"}</p>
            : <AccountForm key={recovering ? "reset" : "login"} locale={locale} />}
        </div>
      </section>
    </div>
  );
}

function ProfileDetails({ user, locale }: { user: User; locale: Locale }) {
  const en = locale === "en";
  const [profile, setProfile] = useState<Profile | null>();
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [editing, setEditing] = useState(false);
  const [avatar, setAvatar] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (editing) return;
    const controller = new AbortController();
    async function load() {
      const { data, error } = await getBrowserSupabase().from("profiles").select("*")
        .eq("user_id", user.id).abortSignal(controller.signal).maybeSingle();
      if (controller.signal.aborted) return;
      setLoadFailed(Boolean(error));
      if (!error) setProfile(data);
    }
    void load();
    window.addEventListener("focus", load);
    return () => {
      controller.abort();
      window.removeEventListener("focus", load);
    };
  }, [user.id, attempt, editing]);

  async function preview(file: File) {
    setBusy(true);
    setError("");
    try {
      setAvatar(await prepareAvatar(file));
    } catch {
      setError(en ? "Choose a valid JPG, PNG or WebP image up to 5 MB." : "请选择有效的 JPG、PNG 或 WebP 图片，大小不超过 5 MB。");
    } finally {
      setBusy(false);
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get("display_name") ?? "").trim();
    if (!name) return setError(en ? "Enter a display name." : "请输入昵称。");
    setBusy(true);
    setError("");
    const { data, error } = await getBrowserSupabase().from("profiles").upsert({
      user_id: user.id, display_name: name, avatar_data: avatar,
    }).select().single();
    setBusy(false);
    if (error) return setError(en ? "Could not save. Please try again." : "资料未保存，请重试。");
    setProfile(data);
    setEditing(false);
    setSaved(true);
  }

  async function signOut() {
    setBusy(true);
    const { error } = await getBrowserSupabase().auth.signOut({ scope: "local" });
    setBusy(false);
    if (error) setError(en ? "Could not sign out. Please try again." : "退出失败，请重试。");
  }

  const picture = editing ? avatar : profile?.avatar_data;
  const inputClass = "mt-2 block min-h-12 w-full border border-black/35 bg-[var(--color-paper)] px-3 py-2 text-base font-normal focus:outline-2 focus:outline-offset-2";

  return (
    <section className="bg-[var(--color-clay)]">
      <div className="editorial-band-inner !pt-9 !pb-5 sm:!pt-12 sm:!pb-8">
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
          <div className="flex min-w-0 flex-1 basis-64 items-center gap-4 sm:gap-6">
            <div className="flex size-16 shrink-0 items-end overflow-hidden rounded-full border border-black/30 bg-[var(--tone-clay-soft)] sm:size-24">
              {picture ? <Image src={picture} unoptimized alt={en ? "Profile photo" : "个人头像"} width={256} height={256} />
                : <ProfileArtwork seed={user.id} />}
            </div>
            <div className="min-w-0 [overflow-wrap:anywhere]">
              <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">{profile?.display_name ?? (en ? "My profile" : "个人主页")}</h1>
            </div>
          </div>
          {!editing && <div className="flex flex-wrap items-center gap-5 text-sm font-semibold">
            {profile !== undefined && <button type="button" disabled={busy} onClick={() => { setError(""); setSaved(false); setAvatar(profile?.avatar_data ?? null); setEditing(true); }} className="inline-flex min-h-11 items-center gap-2 bg-[var(--color-ink)] px-5 text-white hover:bg-black/80">
              <Pencil className="size-4" />{en ? "Edit profile" : "编辑资料"}
            </button>}
            <button type="button" disabled={busy} onClick={signOut} className="inline-flex min-h-11 items-center gap-2 hover:underline">
              <LogOut className="size-4" />{en ? "Sign out" : "退出登录"}
            </button>
          </div>}
        </div>
        {loadFailed && <p role="alert" className="mt-5 text-sm">
          {en ? "Could not load your profile." : "资料加载失败。"}
          <button type="button" className="ml-2 underline" onClick={() => setAttempt(value => value + 1)}>{en ? "Retry" : "重试"}</button>
        </p>}
        {editing && (
          <form onSubmit={save} className="mt-7 flex max-w-md flex-col gap-5 border-t border-black/25 pt-5 text-sm font-semibold">
            <div>
              <div className="flex flex-wrap items-center gap-5">
                <label className="relative inline-flex min-h-11 cursor-pointer items-center gap-2 underline underline-offset-4 focus-within:outline-2">
                  <Upload className="size-4" />{avatar ? en ? "Replace photo" : "更换头像" : en ? "Upload photo" : "上传头像"}
                  <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy}
                    onChange={event => {
                      const file = event.target.files?.[0];
                      event.target.value = "";
                      if (file) void preview(file);
                    }} />
                </label>
                {avatar && <button type="button" disabled={busy} onClick={() => { setAvatar(null); setError(""); }} className="min-h-11 hover:underline">
                  {en ? "Remove photo" : "删除头像"}
                </button>}
              </div>
              <p className="font-normal text-black/70">{en ? "JPG, PNG or WebP up to 5 MB. Cropped to the center." : "支持 JPG、PNG、WebP，最大 5 MB，自动居中裁剪。"}</p>
            </div>
            <label>
              {en ? "Display name" : "昵称"}
              <input name="display_name" maxLength={50} required defaultValue={profile?.display_name} className={inputClass} />
            </label>
            <div className="flex gap-6">
              <button disabled={busy} className="min-h-11 bg-[var(--color-ink)] px-5 text-white hover:bg-black/80 disabled:opacity-60">{busy ? en ? "Processing…" : "处理中…" : en ? "Save profile" : "保存资料"}</button>
              <button type="button" disabled={busy} onClick={() => { setError(""); setEditing(false); }} className="min-h-11 hover:underline">{en ? "Cancel" : "取消"}</button>
            </div>
          </form>
        )}
        {error && <p role="alert" className="mt-4 text-sm font-semibold text-red-950">{error}</p>}
        {saved && <p role="status" className="mt-4 text-sm">{en ? "Profile saved" : "资料已保存"}</p>}
      </div>
    </section>
  );
}
