"use client";

import { useEffect, useState } from "react";
import { Bell, CalendarPlus } from "lucide-react";
import Link from "@/components/NavigationLink";
import { localizeHref, type Locale } from "@/i18n/config";
import { reminderCalendar, reminderTime } from "@/lib/deadlineReminder";
import type { SavedEntry } from "@/lib/favorites";
import { getBrowserSupabase } from "@/lib/supabase/browser";
import { useAccount } from "./AccountProvider";
import { useSavedItems, type SavedItem } from "./useSavedItems";

function useNow() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const timer = setInterval(tick, 30000);
    window.addEventListener("focus", tick);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", tick);
    };
  }, []);
  return now;
}

function scheduleText(time: number, locale: Locale) {
  return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "zh-CN", {
    timeZone: "Asia/Shanghai", dateStyle: "medium", timeStyle: "short",
  }).format(time) + (locale === "en" ? " (UTC+8)" : "（北京时间）");
}

type ReminderProps = { locale: Locale; entry: SavedEntry; item?: SavedItem };

function CalendarLink({ item, locale, time, now }: { item: SavedItem; locale: Locale; time: number; now: number }) {
  const en = locale === "en";
  const due = time <= now;
  const start = due ? now + 600000 : time;
  if (start >= Date.parse(item.conservativeCloseAt!)) return null;
  const calendar = reminderCalendar(item, locale, location.origin, start, now);
  return (
    <a href={`data:text/calendar;charset=utf-8,${encodeURIComponent(calendar)}`} download={`${item.slug}.ics`}
      className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline underline-offset-4">
      <CalendarPlus className="size-4 shrink-0" />
      {en ? "Add to calendar" : "添加到日历"}{due && (en ? " (in 10 min)" : "（10 分钟后）")}
    </a>
  );
}

function CalendarHint({ en }: { en: boolean }) {
  return <p className="text-sm leading-6 text-black/65">
    {en ? "Import the .ics file and enable calendar alerts. If the deadline or reminder changes, replace the event in your calendar."
      : "导入 .ics 文件并开启系统日历通知。截止日期或提醒有变动时，请删除原日程并重新导入。"}
  </p>;
}

export function DeadlineReminder({ locale, entry, item }: ReminderProps) {
  const en = locale === "en";
  const [open, setOpen] = useState(false);
  const days = entry.reminder_days;
  if (!days && (!item || item.status === "closed" || !["date_only", "exact_timestamp"].includes(item.deadlinePrecision))) {
    return <span className="text-sm text-black/55">{en ? "No active deadline" : "暂无可提醒的截止日期"}</span>;
  }
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-11 items-center gap-2 text-sm hover:underline">
        <Bell className={days ? "size-4 fill-current" : "size-4"} />
        {days ? en ? `${days} days before` : `提前 ${days} 天提醒` : en ? "Set reminder" : "设置提醒"}
      </button>
      {open && <ReminderDialog locale={locale} entry={entry} item={item} close={() => setOpen(false)} />}
    </>
  );
}

function ReminderDialog({ locale, entry, item, close }: ReminderProps & { close: () => void }) {
  const { user, refreshFavorites } = useAccount();
  const en = locale === "en";
  const now = useNow();
  const [days, setDays] = useState(entry.reminder_days ?? 7);
  const [state, setState] = useState<"busy" | "failed" | "saved">();
  const available = reminderTime(item, 3, now) !== null;
  const time = days ? reminderTime(item, days, now) : null;

  async function save() {
    if (!user || (days && time === null)) return;
    setState("busy");
    const { error } = await getBrowserSupabase().from("saved_opportunities")
      .update({ reminder_days: days || null }).eq("user_id", user.id)
      .eq("opportunity_slug", entry.opportunity_slug).select("reminder_days").single();
    if (error) return setState("failed");
    refreshFavorites();
    if (!days) return close();
    setState("saved");
  }

  return (
    <dialog ref={node => { if (node && !node.open) node.showModal(); }} onClose={close}
      aria-label={en ? "Deadline reminder" : "截止提醒"}
      className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md bg-[var(--color-paper)] p-6 text-[var(--color-ink)] backdrop:bg-black/45 sm:p-9">
      <h3 className="text-2xl font-bold">{en ? "Deadline reminder" : "截止提醒"}</h3>
      <p className="mt-5 font-semibold [overflow-wrap:anywhere]">{item?.title ?? entry.opportunity_slug}</p>
      <p className="mt-1 text-sm text-black/70">{item?.deadlineDisplay}</p>
      <label className="mt-5 block text-sm font-semibold">
        {en ? "Remind me" : "提醒时间"}
        <select className="mt-2 block h-12 w-full border border-black/30 px-3 text-base" value={days} disabled={state === "busy"}
          onChange={event => { setDays(Number(event.target.value)); setState(undefined); }}>
          {[3, 7, 14].map(value => <option key={value} value={value} disabled={!available}>
            {en ? `${value} days before` : `提前 ${value} 天`}
          </option>)}
          <option value={0}>{en ? "Off" : "关闭提醒"}</option>
        </select>
      </label>
      <p className="my-4 text-sm leading-6">
        {!days ? en ? "This will turn off the reminder on this site." : "保存后将关闭站内提醒。"
          : time === null ? en ? "The deadline is unavailable or has passed." : "项目已截止或暂无明确日期。"
          : time <= now ? en ? "Already in the reminder window. You’ll see it on your profile now." : "已进入提醒期，个人主页会立即显示提醒。"
          : (en ? "On your profile from " : "站内提醒时间为 ") + scheduleText(time, locale)}
      </p>
      {state === "failed" && <p role="alert" className="text-red-800">{en ? "Could not save. Try again." : "提醒保存失败，请重试。"}</p>}
      {state === "saved" && <p role="status" className="font-semibold">{en ? "Reminder saved" : "提醒已保存"}</p>}
      {item && time !== null && (state === "saved" || days === entry.reminder_days) && (
        <>
          <CalendarLink item={item} locale={locale} time={time} now={now} />
          <CalendarHint en={en} />
        </>
      )}
      <div className="mt-6 flex items-center gap-6 text-sm font-semibold">
        {state !== "saved" && <button type="button" onClick={save} disabled={state === "busy" || !!days && time === null}
          className="min-h-11 bg-[var(--color-ink)] px-5 text-white disabled:opacity-50">{en ? "Save reminder" : "保存提醒"}</button>}
        <button type="button" onClick={close} className="min-h-11 underline underline-offset-4">
          {state === "saved" ? en ? "Done" : "完成" : en ? "Cancel" : "取消"}
        </button>
      </div>
    </dialog>
  );
}

function useReminders(items?: SavedItem[] | null) {
  const { savedDetails } = useAccount();
  const now = useNow();
  const bySlug = new Map(items?.map(item => [item.slug, item]));
  const reminders = (savedDetails ?? []).flatMap(entry => {
    if (!entry.reminder_days) return [];
    const item = bySlug.get(entry.opportunity_slug);
    const time = reminderTime(item, entry.reminder_days, now);
    return [{ entry, item, time }];
  }).sort((a, b) => (a.time ?? Infinity) - (b.time ?? Infinity));
  return { reminders, now };
}

export function DueReminderBanner({ items, locale }: { items: SavedItem[]; locale: Locale }) {
  const { reminders, now } = useReminders(items);
  const count = reminders.filter(({ time }) => time !== null && time <= now).length;
  if (!count) return null;
  return (
    <p role="status" className="flex items-center gap-3 bg-[var(--color-sage)] px-4 py-3 text-sm font-semibold">
      <Bell className="size-4" />
      <a href="#reminders" className="underline underline-offset-4">
        {locale === "en" ? `View active deadline reminders (${count})` : `${count} 个项目已进入提醒期，查看截止提醒`}
      </a>
    </p>
  );
}

export function Reminders({ locale }: { locale: Locale }) {
  const en = locale === "en";
  const { items } = useSavedItems(locale);
  const { favoritesError, refreshFavorites } = useAccount();
  const { reminders, now } = useReminders(items);
  return (
    <section className="editorial-band-inner !py-10">
      <h2 className="mb-3 text-3xl font-bold tracking-tight sm:text-4xl">{en ? "Deadline reminders" : "截止提醒"}</h2>
      {favoritesError || items === null ? (
        <p role="alert">{en ? "Failed to load reminders." : "提醒加载失败。"}
          <button type="button" className="ml-2 underline" onClick={refreshFavorites}>{en ? "Retry" : "重试"}</button>
        </p>
      ) : !items ? <p role="status">{en ? "Loading…" : "正在读取提醒…"}</p> : !reminders.length ? (
        <p>{en ? "Set a reminder on a residency in " : "还没有提醒。前往"}
          <a href="#saved" className="font-semibold underline underline-offset-4">{en ? "Saved" : "我的收藏"}</a>
          {en ? "." : "，在项目下方选择「设置提醒」。"}
        </p>
      ) : (
        <>
          <CalendarHint en={en} />
          <div className="mt-6 border-t border-black/30">
            {reminders.map(({ item, entry, time }) => (
              <article key={entry.opportunity_slug} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-black/20 py-5">
                <div className="min-w-0 flex-1 basis-72 [overflow-wrap:anywhere]">
                  {time === null ? <p className="text-sm">{en ? "Inactive" : "提醒已失效"}</p>
                    : time <= now ? <p className="text-sm font-semibold text-red-800">{en ? "Deadline approaching" : "即将截止"}</p>
                    : <p className="text-sm">{(en ? "Reminder on " : "提醒时间为 ") + scheduleText(time, locale)}</p>}
                  <h3 className="my-1 text-xl font-semibold">{item ?
                    <Link className="hover:underline" href={localizeHref(`/opportunities/${item.slug}`, locale)}>{item.title}</Link>
                    : en ? "No longer listed" : "项目已下架"}</h3>
                  <p className="text-sm text-black/70">{item?.deadlineDisplay ?? entry.opportunity_slug}</p>
                </div>
                <div className="flex flex-wrap gap-x-6">
                  <DeadlineReminder entry={entry} item={item} locale={locale} />
                  {item && time !== null && <CalendarLink item={item} time={time} now={now} locale={locale} />}
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
