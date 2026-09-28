"use client";

import { FormEvent, useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Locale } from "@/i18n/config";

type WaitlistFormProps = {
  compact?: boolean;
  locale?: Locale;
};

export function WaitlistForm({
  compact = false,
  locale = "zh",
}: WaitlistFormProps) {
  const copy = locale === "en" ? {
    required: "Please enter your name and email address.",
    invalidEmail: "Please enter a valid email address.",
    success: "You’re on the beta list",
    successHelp: "We’ve saved your details and will prioritise your invitation when testing opens.",
    name: "Name",
    namePlaceholder: "Your name",
    email: "Email",
    interests: "What are you looking for?",
    interestsPlaceholder: "For example: low-cost international residencies or support with an English artist statement",
    submit: "Join the waitlist",
  } : {
    required: "请填写姓名和邮箱。",
    invalidEmail: "请填写有效邮箱。",
    success: "已加入候补名单",
    successHelp: "我们记录了你的信息。正式开放测试时，会优先发送邀请。",
    name: "姓名",
    namePlaceholder: "你的姓名",
    email: "邮箱",
    interests: "关注方向",
    interestsPlaceholder: "例如：寻找低成本海外驻留、准备英文 Artist Statement",
    submit: "加入 Waitlist",
  };
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!name.trim() || !email.trim()) {
      setError(copy.required);
      return;
    }

    if (!email.includes("@")) {
      setError(copy.invalidEmail);
      return;
    }

    setError("");
    setSubmitted(true);
  }

  if (submitted) {
    return (
      <div className="border-t border-emerald-900/30 bg-[var(--color-sage)] p-5 text-emerald-950">
        <Check className="mb-4 size-6" />
        <p className="text-base font-semibold">{copy.success}</p>
        <p className="mt-2 text-sm leading-6 text-emerald-950/75">
          {copy.successHelp}
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={cn("space-y-4", compact ? "" : "border-t border-black/25 bg-white p-5")}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className={cn("mb-2 block text-xs font-medium uppercase tracking-[0.14em]", compact ? "text-zinc-400" : "text-zinc-500")}>
            {copy.name}
          </span>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="h-11 w-full rounded-md border border-black/25 bg-white px-3 text-sm text-zinc-950 outline-none transition placeholder:text-zinc-400 focus:border-zinc-950"
            placeholder={copy.namePlaceholder}
          />
        </label>
        <label className="block">
          <span className={cn("mb-2 block text-xs font-medium uppercase tracking-[0.14em]", compact ? "text-zinc-400" : "text-zinc-500")}>
            {copy.email}
          </span>
          <input
            value={email}
            type="email"
            onChange={(event) => setEmail(event.target.value)}
            className="h-11 w-full rounded-md border border-black/25 bg-white px-3 text-sm text-zinc-950 outline-none transition placeholder:text-zinc-400 focus:border-zinc-950"
            placeholder="name@example.com"
          />
        </label>
      </div>

      <label className="block">
        <span className={cn("mb-2 block text-xs font-medium uppercase tracking-[0.14em]", compact ? "text-zinc-400" : "text-zinc-500")}>
          {copy.interests}
        </span>
        <textarea
          value={note}
          onChange={(event) => setNote(event.target.value)}
          className="min-h-24 w-full rounded-md border border-black/25 bg-white px-3 py-3 text-sm text-zinc-950 outline-none transition placeholder:text-zinc-400 focus:border-zinc-950"
          placeholder={copy.interestsPlaceholder}
        />
      </label>

      {error ? <p className="bg-[var(--color-clay)] px-3 py-2 text-sm text-red-950">{error}</p> : null}

      <button
        type="submit"
        className="text-arrow-action"
      >
        {copy.submit}
        <ArrowRight className="size-4" />
      </button>
    </form>
  );
}
