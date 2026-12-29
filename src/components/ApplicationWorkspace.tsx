"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { localizeHref, type Locale } from "@/i18n/config";
import { accountConfigured, getBrowserSupabase } from "@/lib/supabase/browser";
import { materialRecord } from "@/modules/applications/materials";
import { readWorkspace } from "@/modules/applications/workspace";
import { getApplicationProgress } from "@/modules/applications/progress";
import { AccountForm } from "./AccountForm";
import { AccountProvider, useAccount } from "./AccountProvider";
import { ApplicationChecklist } from "./ApplicationChecklist";
import { MaterialLibrary } from "./MaterialLibrary";
import Link from "./NavigationLink";

type Props = { locale: Locale; view: "applications" | "materials" };
type WorkspaceData = Awaited<ReturnType<typeof readWorkspace>>;

export function ApplicationWorkspace(props: Props) {
  return <AccountProvider loadFavorites={false}><AccountGate {...props} /></AccountProvider>;
}

function AccountGate({ locale, view }: Props) {
  const { user, recovering } = useAccount();
  const en = locale === "en";
  if (user && !recovering) return <Workspace key={user.id} userId={user.id} locale={locale} view={view} />;
  return (
    <section className="editorial-band-inner">
      {!accountConfigured ? <p role="alert">{en ? "Account services unavailable." : "账号服务暂不可用。"}</p>
        : user === undefined ? <p role="status">{en ? "Loading…" : "正在读取账号…"}</p>
        : <div className="mx-auto max-w-md">
          <p className="mb-6 text-sm text-black/65">{en ? "Sign in to sync your application checklists and material records." : "登录后即可在不同设备上同步申请清单和材料记录。"}</p>
          <AccountForm key={recovering ? "reset" : "login"} locale={locale} />
        </div>}
    </section>
  );
}

function Workspace({ userId, locale, view }: Props & { userId: string }) {
  const en = locale === "en";
  const [data, setData] = useState<WorkspaceData>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const sequence = useRef(0);
  const ready = !!data;

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const request = ++sequence.current;
      try {
        const latest = await readWorkspace(userId, locale);
        if (!cancelled && request === sequence.current) {
          setData(latest);
          setError("");
        }
      } catch {
        if (!cancelled && request === sequence.current) setError(en ? "Could not load your records." : "记录加载失败。");
      }
    };
    void load();
    window.addEventListener("focus", load);
    return () => {
      cancelled = true;
      window.removeEventListener("focus", load);
    };
  }, [en, locale, userId, revision]);

  useEffect(() => {
    if (ready && view === "applications" && location.hash) {
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
    }
  }, [ready, view]);

  async function change(write: () => PromiseLike<unknown>, preview?: WorkspaceData) {
    if (busy || !data) return false;
    sequence.current++;
    setBusy(true);
    if (preview) setData(preview);
    setError("");
    try {
      await write();
      sequence.current++;
      setData(await readWorkspace(userId, locale, data.projects.flatMap(project => project.info ?? [])));
      return true;
    } catch (cause) {
      if (preview) setData(data);
      setError(cause instanceof Error && cause.message === "invalid-file"
        ? en ? "Select a nonempty file with a name up to 255 characters." : "请选择非空文件，文件名最多 255 字。"
        : en ? "Could not sync. Reload to check the latest state." : "同步失败，请重新读取最新记录。");
      return false;
    } finally {
      setBusy(false);
    }
  }

  if (!data && !error) return <p role="status" className="editorial-band-inner">{en ? "Loading…" : "正在读取记录…"}</p>;
  const problem = error && <p role="alert" className="sticky top-[73px] z-10 bg-[var(--color-paper)] px-5 py-3 text-center text-sm text-red-900">
    {error}<button className="ml-3 underline" disabled={busy} onClick={() => setRevision(value => value + 1)}>{en ? "Reload" : "重新读取"}</button>
  </p>;
  if (!data) return problem;
  const db = getBrowserSupabase();
  const { projects, materials } = data;
  async function register(file: File, itemId?: string) {
    const record = materialRecord(file, itemId);
    const { data } = await db.from("material_library").insert({ user_id: userId, ...record }).select("id").single().throwOnError();
    return data.id;
  }

  if (view === "materials") {
    return <>{problem}
      <MaterialLibrary locale={locale} busy={busy} materials={materials.map(file => ({
        ...file, projects: projects.filter(project => project.attachments.some(link => link.material_id === file.id))
          .map(({ slug, info }) => ({ slug, title: info?.title ?? slug })),
      }))}
        onRegister={file => change(() => register(file))}
        onDelete={file => change(() => db.from("material_library").delete()
          .eq("user_id", userId).eq("id", file.id).select("id").single().throwOnError())}
        onClassify={(file, category, reusable) => change(() => db.from("material_library")
          .update({ category, reusable }).eq("user_id", userId).eq("id", file.id).select("id").single().throwOnError())}
      />
    </>;
  }

  return (
    <>{problem}
      <section className="editorial-band-inner !pt-10">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/25 pb-6">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            {en ? "Preparation" : "申请进度"}<span className="ml-3 text-xl font-normal tabular-nums text-black/60">{projects.length}</span>
          </h2>
          <Link className="text-arrow-action" href={localizeHref("/opportunities", locale)}>
            {en ? "Browse residencies" : "浏览驻留机会"}<ArrowRight />
          </Link>
        </div>
        {!projects.length && <div className="py-16 text-center">
          <h3 className="text-xl font-semibold">{en ? "No applications yet" : "还没有申请项目"}</h3>
          <p className="mt-3 text-sm text-black/65">{en ? "Open a residency and choose “Add to applications”." : "打开驻留项目详情，点击「加入申请清单」即可开始准备。"}</p>
        </div>}
        {projects.map(({ id, slug, info, groups, steps, attachments }) => {
          const owner = { user_id: userId, application_id: id };
          const progress = getApplicationProgress(groups, steps, attachments);
          const link = (item_id: string, material_id: string, linked: boolean) =>
            db.from("application_attachments").upsert({ ...owner, item_id, material_id, linked }).throwOnError();

          return (
            <article id={slug} key={id} className="scroll-mt-[73px] border-b border-black/25 py-9">
              <div className="flex flex-wrap items-center justify-between gap-x-6">
                <span className="bg-[var(--color-charcoal)] px-3 py-1 text-xs font-bold text-[var(--color-paper)]">
                  {!info ? en ? "No longer listed" : "项目已下架"
                    : info.status === "closed" ? en ? "Closed" : "已截止"
                    : progress.percentage === 100 ? en ? "Prepared" : "已备齐"
                    : en ? "In preparation" : "准备中"}
                </span>
                <button type="button" className="min-h-11 text-sm text-black/65 hover:underline" disabled={busy} onClick={() => {
                  if (window.confirm(en ? "Remove this application and its progress? Your material records will be kept."
                    : "移出这个项目并清除其准备进度？「我的材料」中的记录会保留。")) {
                    void change(() => db.from("applications").delete().eq("user_id", userId).eq("id", id).throwOnError());
                  }
                }}>{en ? "Remove from list" : "移出清单"}</button>
              </div>
              {info ? <>
                <h3 className="mt-3 text-2xl font-bold tracking-tight [overflow-wrap:anywhere] sm:text-3xl">
                  <Link className="hover:underline" href={localizeHref(`/opportunities/${slug}`, locale)}>{info.title}</Link>
                </h3>
                <div className="mt-2 flex flex-wrap items-center gap-x-6 text-sm leading-6">
                  <p className="text-zinc-600">{info.location} · {info.status !== "rolling" && (en ? "Deadline " : "截止 ")}{info.deadlineDisplay} · {en ? "Funding " : "资助 "}{info.funding}</p>
                  {info.status !== "closed" && <a href={info.applicationUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-1 font-semibold hover:underline">
                    {en ? "Official call" : "查看官方申请要求"}<ArrowUpRight className="size-4" />
                  </a>}
                </div>
                <ApplicationChecklist locale={locale} groups={groups} steps={steps} attachments={attachments} busy={busy}
                  onAdd={item => change(() => db.from("application_custom_items")
                    .insert({ ...owner, ...item }).throwOnError())}
                  onRemove={item_id => change(() => db.from("application_custom_items")
                    .delete().match({ ...owner, item_id }).throwOnError())}
                  onStep={(item_id, state) => {
                    const updated = steps.filter(step => step.item_id !== item_id);
                    if (state) updated.push({ application_id: id, item_id, state });
                    return change(() => state
                      ? db.from("application_steps").upsert({ ...owner, item_id, state }).throwOnError()
                      : db.from("application_steps").delete().match({ ...owner, item_id }).throwOnError(), {
                      materials, projects: projects.map(project => project.id === id ? { ...project, steps: updated } : project),
                    });
                  }}
                  files={{
                    materials,
                    onAttach: (itemId, materialId) => change(() => link(itemId, materialId, true)),
                    onDetach: (itemId, materialId) => change(() => link(itemId, materialId, false)),
                    onRegister: (itemId, file) => change(async () => link(itemId, await register(file, itemId), true)),
                  }}
                />
              </> : <p className="mt-3 text-sm [overflow-wrap:anywhere]">{slug}</p>}
            </article>
          );
        })}
      </section>
    </>
  );
}
