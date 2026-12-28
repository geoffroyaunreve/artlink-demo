"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { localizeHref, type Locale } from "@/i18n/config";
import { getBrowserSupabase } from "@/lib/supabase/browser";
import { useAccount } from "./AccountProvider";

type Mode = "login" | "register" | "forgot" | "reset";

function authError(code: string | undefined, en: boolean) {
  switch (code) {
    case "invalid_credentials": return en ? "Incorrect email or password." : "邮箱或密码不正确，请重试。";
    case "email_not_confirmed": return en ? "Confirm your email before signing in." : "请先在邮箱中确认注册，再登录。";
    case "weak_password": return en ? "Use a longer password with letters and numbers." : "请使用更长且包含字母和数字的密码。";
    case "same_password": return en ? "Choose a different password." : "请使用与原密码不同的新密码。";
    case "user_already_exists": return en ? "This email is already registered. Sign in instead." : "该邮箱已注册，请直接登录。";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit": return en ? "Too many attempts. Try again later." : "操作过于频繁，请稍后再试。";
    default: return en ? "Could not complete the request. Please try again." : "操作失败，请稍后重试。";
  }
}

export function AccountForm({ locale, onAuthenticated }: {
  locale: Locale;
  onAuthenticated?: (userId: string) => void;
}) {
  const en = locale === "en";
  const { user, recovering, endRecovery } = useAccount();
  const [mode, setMode] = useState<Mode>(recovering ? "reset" : "login");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const login = mode === "login";
  const register = mode === "register";
  const reset = mode === "reset";
  const title = {
    login: en ? "Sign in" : "登录",
    register: en ? "Create account" : "创建账号",
    forgot: en ? "Reset password" : "找回密码",
    reset: en ? "Set new password" : "设置新密码",
  }[mode];
  const inputClass = "block h-12 w-full border-b border-black/40 bg-transparent text-base font-normal outline-none focus:border-black focus:shadow-[0_1px_0_currentColor] placeholder:text-black/50";

  function switchMode(next: Mode) {
    setError("");
    setNotice("");
    setVisible(false);
    setMode(next);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const email = String(values.get("email") ?? "").trim();
    const password = String(values.get("password") ?? "");
    const redirectTo = window.location.origin + localizeHref("/profile", locale);
    const auth = getBrowserSupabase().auth;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (mode === "forgot") {
        const { error } = await auth.resetPasswordForEmail(email, { redirectTo });
        if (error) return setError(authError(error.code, en));
        setNotice(en ? "If you have an account, check your inbox for a password reset link." : "如果该邮箱已注册，请查收重置密码邮件。");
      } else if (reset) {
        const { error } = await auth.updateUser({ password });
        if (error) return setError(authError(error.code, en));
        endRecovery();
      } else {
        const { data, error } = register
          ? await auth.signUp({ email, password, options: { emailRedirectTo: redirectTo } })
          : await auth.signInWithPassword({ email, password });
        if (error) return setError(authError(error.code, en));
        if (data.session) onAuthenticated?.(data.session.user.id);
        else if (onAuthenticated) setNotice(en ? "Confirm your email, then return here to save the residency." : "请查收邮件，确认注册后回到这里收藏项目。");
        else setNotice(en ? "Check your inbox and confirm your email to sign in." : "请查收注册邮件，点击确认链接后登录。");
      }
    } catch {
      setError(authError(undefined, en));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="w-full" aria-busy={busy}>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2>
        {!reset && <button type="button" className="min-h-11 text-sm font-semibold underline underline-offset-4 hover:opacity-65" disabled={busy} onClick={() => switchMode(login ? "register" : "login")}>
          {login ? en ? "Sign up" : "注册" : en ? "Back to sign in" : "返回登录"}
        </button>}
      </div>
      {reset && <p className="mt-4 text-sm [overflow-wrap:anywhere]">{user?.email}</p>}
      {!reset && <label className="mt-8 block text-sm font-semibold">
        {en ? "Email" : "邮箱"}
        <input required name="email" type="email" autoComplete="email" placeholder="name@example.com" className={inputClass} />
      </label>}
      {mode !== "forgot" && <div className="relative mt-6">
        <label className="block text-sm font-semibold">
          {reset ? en ? "New password" : "新密码" : en ? "Password" : "密码"}
          <input key={mode} required name="password" type={visible ? "text" : "password"} minLength={login ? undefined : 8}
            autoComplete={login ? "current-password" : "new-password"} className={inputClass + " pr-12"}
            placeholder={login ? en ? "Enter your password" : "请输入密码" : en ? "At least 8 characters" : "至少 8 位字符"} />
        </label>
        <button type="button" className="absolute right-0 bottom-0 grid size-12 place-items-center text-black/65 hover:text-black" onClick={() => setVisible(!visible)}
          aria-label={visible ? en ? "Hide password" : "隐藏密码" : en ? "Show password" : "显示密码"}>
          {visible ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
        </button>
      </div>}
      {login && <div className="text-right">
        <button type="button" className="min-h-11 text-sm hover:underline" onClick={() => switchMode("forgot")} disabled={busy}>{en ? "Forgot password?" : "忘记密码？"}</button>
      </div>}
      {error && <p role="alert" className="mt-4 text-sm text-red-800">{error}</p>}
      {notice && <p role="status" className="mt-4 bg-[var(--color-sage)] p-4 text-sm leading-6">{notice}</p>}
      <button disabled={busy} className="mt-6 flex min-h-13 w-full items-center justify-between gap-4 bg-[var(--color-ink)] px-5 font-semibold text-white transition-colors hover:bg-black/80 disabled:opacity-60">
        {busy ? en ? "Please wait…" : "请稍候…" : mode === "forgot" ? en ? "Send reset link" : "发送重置链接" : title}
        <ArrowRight className="size-5" />
      </button>
    </form>
  );
}
