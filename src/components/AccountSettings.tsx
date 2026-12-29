"use client";

import { useState, type FormEvent } from "react";
import { createClient, type User } from "@supabase/supabase-js";
import { ChevronDown } from "lucide-react";
import { localizeHref, type Locale } from "@/i18n/config";
import { getBrowserSupabase } from "@/lib/supabase/browser";
import type { Database } from "@/lib/supabase/database.types";

type Action = "password" | "email" | "delete";

function settingsError(code: string | undefined, en: boolean) {
  switch (code) {
    case "invalid_credentials": return en ? "Incorrect current password." : "当前密码不正确，请重试。";
    case "email_exists":
    case "user_already_exists": return en ? "That email is already in use." : "该邮箱已被使用。";
    case "email_address_invalid": return en ? "Enter a valid email." : "请输入有效的邮箱地址。";
    case "same_password": return en ? "Choose a different password." : "新密码不能与当前密码相同。";
    case "weak_password": return en ? "Use a stronger password with letters and numbers." : "请使用更长且包含字母和数字的密码。";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit": return en ? "Too many attempts. Try again later." : "操作过于频繁，请稍后再试。";
    default: return en ? "Could not complete the request. Try again." : "操作失败，请稍后重试。";
  }
}

export function AccountSettings({ user, locale }: { user: User; locale: Locale }) {
  const en = locale === "en";
  const [open, setOpen] = useState<Action>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState<{ action: Action; text: string }>();
  const actions = [
    ["password", en ? "Change password" : "修改密码", en ? "Save password" : "保存新密码"],
    ["email", en ? "Change email" : "更换邮箱", en ? "Send confirmation" : "发送确认邮件"],
    ["delete", en ? "Delete account" : "注销账号", en ? "Permanently delete account" : "永久注销账号"],
  ] as const;
  const inputClass = "mt-2 block min-h-12 w-full border border-black/35 bg-[var(--color-paper)] px-3 py-2 text-base font-normal focus:outline-2 focus:outline-offset-2";

  function toggle(action: Action) {
    setOpen(open === action ? undefined : action);
    setError("");
    setNotice(undefined);
  }

  async function submit(event: FormEvent<HTMLFormElement>, action: Action) {
    event.preventDefault();
    if (busy || !user.email) return;
    const form = new FormData(event.currentTarget);
    const current = String(form.get("current") ?? "");
    const password = String(form.get("password") ?? "");
    const email = String(form.get("email") ?? "").trim();
    if (action === "password" && password !== form.get("confirm")) {
      return setError(en ? "New passwords do not match." : "两次输入的新密码不一致。");
    }
    if (action === "email" && email.toLowerCase() === user.email.toLowerCase()) {
      return setError(en ? "Enter a different email." : "请输入与当前邮箱不同的新邮箱。");
    }
    setBusy(true);
    setError("");
    try {
      const browser = getBrowserSupabase();
      // Keep the fresh deletion session isolated from account switches in other tabs.
      const client = action === "delete" ? createClient<Database>(
        process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
        { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: `delete-${Date.now()}` } },
      ) : browser;
      const login = await client.auth.signInWithPassword({ email: user.email, password: current });
      if (login.error) return setError(settingsError(login.error.code, en));
      if (login.data.user.id !== user.id) {
        await client.auth.signOut({ scope: "local" });
        return setError(en ? "Account changed. Sign in again." : "账号已更改，请重新登录。");
      }
      if (action === "delete") {
        const { error } = await client.rpc("delete_my_account");
        if (error) {
          await client.auth.signOut({ scope: "local" });
          return setError(settingsError(error.code, en));
        }
        const { data } = await browser.auth.getSession();
        if (data.session?.user.id === user.id) await browser.auth.signOut({ scope: "local" });
        return;
      }
      const { data, error } = action === "password"
        ? await client.auth.updateUser({ password, current_password: current })
        : await client.auth.updateUser({ email }, { emailRedirectTo: window.location.origin + localizeHref("/profile", locale) });
      if (error) return setError(settingsError(error.code, en));
      setOpen(undefined);
      setNotice({ action, text: action === "password" ? en ? "Password changed." : "密码已修改。"
        : data.user.email?.toLowerCase() === email.toLowerCase() ? en ? "Email changed." : "邮箱已更换。"
        : en ? "Check both inboxes and confirm each link to finish." : "请在新旧邮箱中分别点击确认链接，完成更换。" });
    } catch {
      setError(settingsError(undefined, en));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="editorial-band-inner !py-10">
      <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{en ? "Account settings" : "账号设置"}</h2>
      <p className="mt-3 text-black/70 [overflow-wrap:anywhere]">{user.email}</p>
      <div className="mt-8 divide-y divide-black/20 border-y border-black/20">
        {actions.map(([action, label, confirm]) => (
          <div key={action}>
            <button type="button" disabled={busy} aria-expanded={open === action} onClick={() => toggle(action)}
              className={`flex min-h-16 w-full items-center justify-between gap-4 text-left text-lg font-semibold hover:opacity-70 ${action === "delete" ? "text-red-800" : ""}`}>
              {label}<ChevronDown aria-hidden className={`size-5 ${open === action ? "rotate-180" : ""}`} />
            </button>
            {action === "email" && user.new_email && <p className="pb-4 text-sm [overflow-wrap:anywhere]">
              {en ? "Awaiting confirmation for " : "等待确认新邮箱 "}{user.new_email}
            </p>}
            {notice?.action === action && <p role="status" className="mb-5 bg-[var(--color-sage)] p-4 text-sm">{notice.text}</p>}
            {open === action && <form onSubmit={event => submit(event, action)} aria-busy={busy} className="max-w-xl pb-7">
              <fieldset disabled={busy} className="space-y-5 text-sm">
                {action === "email" && <p className="leading-6">{en ? "Confirm the change from both your current and new email addresses." : "更换邮箱需要在新旧两个邮箱中分别确认。"}</p>}
                {action === "delete" && <p className="leading-6 text-red-800">{en
                  ? "This permanently deletes your account, profile, preferences, saved residencies, groups, notes, reminders, application checklists and material records."
                  : "注销将永久删除账号、个人资料、偏好设置、收藏、分组、备注、提醒、申请清单和材料记录。"}</p>}
                <label className="block font-semibold">{en ? "Current password" : "当前密码"}
                  <input required type="password" name="current" autoComplete="current-password" className={inputClass} />
                </label>
                {action === "password" && <>
                  <label className="block font-semibold">{en ? "New password" : "新密码"}
                    <input required type="password" name="password" minLength={8} autoComplete="new-password" placeholder={en ? "At least 8 characters" : "至少 8 位字符"} className={inputClass} />
                  </label>
                  <label className="block font-semibold">{en ? "Confirm new password" : "确认新密码"}
                    <input required type="password" name="confirm" minLength={8} autoComplete="new-password" className={inputClass} />
                  </label>
                </>}
                {action === "email" && <label className="block font-semibold">{en ? "New email" : "新邮箱"}
                  <input required type="email" name="email" autoComplete="email" className={inputClass} />
                </label>}
                {action === "delete" && <label className="flex min-h-11 items-center gap-3">
                  <input required type="checkbox" className="size-5 shrink-0 accent-red-800" />
                  {en ? "I understand my account and data cannot be recovered." : "我确认永久注销账号，且了解所有数据无法恢复。"}
                </label>}
                {error && <p role="alert" className="text-red-800">{error}</p>}
                <div className="flex flex-wrap gap-x-6 gap-y-2 font-semibold">
                  <button className={`min-h-11 px-5 text-white hover:opacity-80 disabled:opacity-60 ${action === "delete" ? "bg-red-800" : "bg-[var(--color-ink)]"}`}>
                    {busy ? en ? "Please wait…" : "请稍候…" : confirm}
                  </button>
                  <button type="button" onClick={() => toggle(action)} className="min-h-11 hover:underline">{en ? "Cancel" : "取消"}</button>
                </div>
              </fieldset>
            </form>}
          </div>
        ))}
      </div>
    </section>
  );
}
