import Link from "next/link";
import { ArrowRight, Bell, ClipboardList, Languages, MapPin, UserRound } from "lucide-react";
import { applicationItems, getOpportunityBySlug } from "@/data/mockData";
import { ProfileFavorites } from "@/components/ProfileFavorites";
import type { Locale } from "@/i18n/config";
import { localizeHref } from "@/i18n/config";
import { getLocalizedOpportunity } from "@/legacy/opportunities/mockAdapter";

export const metadata = {
  title: "我的申请资料 | Residency Lab 驻留实验室",
};

const profile = {
  name: "Aria",
  location: "上海",
  stage: "青年艺术家 / 新媒体与影像",
  languages: "中文 / 英文",
  portfolio: "作品集完整度 82%",
};

export function ProfilePageView({ locale }: { locale: Locale }) {
  const copy = locale === "en" ? {
    location: "Shanghai",
    stage: "Emerging artist / New media and moving image",
    languages: "Chinese / English",
    portfolio: "Portfolio 82% complete",
    improve: "Complete matching profile",
    stageLabel: "Career stage",
    languageLabel: "Application languages",
    materialsLabel: "Materials status",
    reminder: "Today’s reminders",
    reminderText: "Two material tasks need updates, and one residency closes in under two weeks.",
    notifications: "View notifications",
    progress: "Application progress",
    applications: "View applications",
    match: "Match",
    deadline: "Deadline",
    statuses: ["In preparation", "Considering", "Awaiting result"],
  } : {
    location: profile.location,
    stage: profile.stage,
    languages: profile.languages,
    portfolio: profile.portfolio,
    improve: "完善匹配资料",
    stageLabel: "创作阶段",
    languageLabel: "申请语言",
    materialsLabel: "材料状态",
    reminder: "今日提醒",
    reminderText: "2 个材料任务需要更新，1 个驻留项目距离截止日期不足两周。",
    notifications: "查看通知",
    progress: "申请进度",
    applications: "查看申请清单",
    match: "匹配度",
    deadline: "截止",
    statuses: applicationItems.map((item) => item.status),
  };
  const activeApplications = applicationItems
    .map((item) => {
      const opportunity = getOpportunityBySlug(item.opportunitySlug);
      return opportunity ? { item, opportunity } : null;
    })
    .filter(Boolean);

  return (
    <div>
      <section className="bg-[var(--color-clay)]">
        <div className="editorial-band-inner">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-zinc-700">My residency profile</p>
          <div className="mt-7 flex flex-col gap-8 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex size-20 shrink-0 items-center justify-center rounded-full bg-zinc-950 text-3xl font-bold text-white">
                A
              </div>
              <div>
                <h1 className="text-5xl font-bold tracking-tight text-zinc-950 sm:text-6xl">{profile.name}</h1>
                <p className="mt-4 flex items-center gap-2 text-sm text-zinc-600">
                  <MapPin className="size-4" />
                  {copy.location} · {copy.stage}
                </p>
              </div>
            </div>
            <Link
              href={localizeHref("/artist-entry", locale)}
              className="text-arrow-action text-zinc-950"
            >
              {copy.improve}
              <ArrowRight className="size-4" />
            </Link>
          </div>

          <div className="mt-12 grid border-t border-black/25 md:grid-cols-3">
            <div className="border-b border-black/20 py-6 pr-5 md:border-r">
              <UserRound className="size-5 text-zinc-500" />
              <p className="mt-4 text-sm text-zinc-500">{copy.stageLabel}</p>
              <p className="mt-1 font-semibold text-zinc-950">{copy.stage}</p>
            </div>
            <div className="border-b border-black/20 py-6 md:border-r md:px-5">
              <Languages className="size-5 text-zinc-500" />
              <p className="mt-4 text-sm text-zinc-500">{copy.languageLabel}</p>
              <p className="mt-1 font-semibold text-zinc-950">{copy.languages}</p>
            </div>
            <div className="border-b border-black/20 py-6 md:pl-5">
              <ClipboardList className="size-5 text-zinc-500" />
              <p className="mt-4 text-sm text-zinc-500">{copy.materialsLabel}</p>
              <p className="mt-1 font-semibold text-zinc-950">{copy.portfolio}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[var(--color-mist)] text-[var(--color-ink)]">
        <div className="editorial-band-inner grid gap-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div>
            <Bell className="size-6 text-zinc-700" />
            <h2 className="mt-5 text-4xl font-bold tracking-tight sm:text-5xl">{copy.reminder}</h2>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-zinc-700">
            {copy.reminderText}
            </p>
          </div>
          <Link href={localizeHref("/notifications", locale)} className="text-arrow-action">
            {copy.notifications}
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>

      <section className="bg-[var(--tone-mist-soft)]">
        <div className="editorial-band-inner">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-zinc-600">Application snapshot</p>
              <h2 className="mt-5 text-4xl font-bold tracking-tight text-zinc-950 sm:text-5xl">{copy.progress}</h2>
            </div>
            <Link href={localizeHref("/applications", locale)} className="text-arrow-action hidden text-zinc-950 sm:inline-flex">
              {copy.applications}
              <ArrowRight className="size-4" />
            </Link>
          </div>

          <div className="mt-10 grid gap-x-8 gap-y-10 xl:grid-cols-3">
            {activeApplications.map((entry, index) => {
              if (!entry) {
                return null;
              }
              const displayOpportunity = getLocalizedOpportunity(entry.opportunity, locale);

              return (
                <Link key={entry.opportunity.slug} href={localizeHref(`/opportunities/${entry.opportunity.slug}`, locale)} className="border-t border-black/25 py-6">
                  <div className="flex items-start justify-between gap-4">
                    <span className="bg-[var(--color-charcoal)] px-2.5 py-1 text-xs font-bold text-[var(--color-paper)]">{copy.statuses[index]}</span>
                    <div className="text-right">
                      <p className="text-[10px] font-bold text-zinc-500">{copy.match}</p>
                      <p className="mt-1 text-3xl font-bold">{entry.opportunity.matchScore}%</p>
                    </div>
                  </div>
                  <p className="mt-5 line-clamp-2 font-bold text-zinc-950">{displayOpportunity.title}</p>
                  <p className="mt-3 text-sm text-zinc-600">{displayOpportunity.location} · {copy.deadline} {entry.opportunity.deadline}</p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <ProfileFavorites locale={locale} />
    </div>
  );
}

export default function ProfilePage() {
  return <ProfilePageView locale="zh" />;
}
