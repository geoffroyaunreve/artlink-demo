import type { DeadlinePrecision } from "@/modules/opportunities/types";
import { localizeHref, type Locale } from "@/i18n/config";

type Deadline = {
  deadlinePrecision: DeadlinePrecision;
  deadlineDate: string | null;
  conservativeCloseAt: string | null;
};

export function reminderTime(item: Deadline | undefined, days: number, now: number) {
  if (!item?.conservativeCloseAt || Date.parse(item.conservativeCloseAt) <= now) return null;
  // A date without a published time has a reminder at 09:00 Beijing time, not an inferred cutoff.
  const anchor = item.deadlinePrecision === "exact_timestamp" ? item.conservativeCloseAt
    : item.deadlinePrecision === "date_only" && item.deadlineDate ? `${item.deadlineDate}T09:00:00+08:00` : null;
  return anchor ? Date.parse(anchor) - days * 86400000 : null;
}

function calendarText(value: string) {
  return value.replace(/[\\,;]/g, "\\$&").replace(/\r\n?|\n/g, "\\n");
}

function timestamp(time: number) {
  return new Date(time).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

// iCalendar lines are folded after at most 75 octets, including the continuation space.
function fold(line: string) {
  const encoder = new TextEncoder();
  let bytes = 0;
  let value = "";
  for (const char of line) {
    const width = encoder.encode(char).length;
    if (bytes + width > 75) {
      value += "\r\n ";
      bytes = 1;
    }
    value += char;
    bytes += width;
  }
  return value;
}

export function reminderCalendar(
  item: { slug: string; title: string; deadlineDisplay: string },
  locale: Locale, origin: string, time: number, now: number,
) {
  const title = calendarText(`${locale === "en" ? "Application reminder" : "申请提醒"} · ${item.title}`);
  const url = new URL(localizeHref(`/opportunities/${item.slug}`, locale), origin);
  const description = calendarText(`${locale === "en" ? "Deadline" : "截止日期"} · ${item.deadlineDisplay}\n${url.href}`);
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Residency Lab//Reminders//EN",
    "BEGIN:VEVENT", `UID:${item.slug}@${url.hostname}`, `DTSTAMP:${timestamp(now)}`,
    `DTSTART:${timestamp(time)}`, "DURATION:PT15M", "TRANSP:TRANSPARENT",
    `SUMMARY:${title}`, `DESCRIPTION:${description}`, `URL:${url.href}`,
    "BEGIN:VALARM", "TRIGGER:PT0S", "ACTION:DISPLAY", `DESCRIPTION:${title}`,
    "END:VALARM", "END:VEVENT", "END:VCALENDAR", "",
  ].map(fold).join("\r\n");
}
