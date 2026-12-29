"use client";

import { useState } from "react";
import { FilePlus2, FileText, Search, Trash2 } from "lucide-react";
import Link from "@/components/NavigationLink";
import { localizeHref, type Locale } from "@/i18n/config";
import { materialTypes } from "@/modules/applications/reuse";
import type { Material } from "@/modules/applications/types";

type LibraryProps = {
  locale: Locale;
  materials: (Material & { projects: { slug: string; title: string }[] })[];
  busy: boolean;
  onRegister: (file: File) => Promise<void>;
  onDelete: (material: Material) => Promise<void>;
  onClassify: (material: Material, category: string | null, reusable: boolean) => Promise<void>;
};

function fileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.ceil(bytes / 1024)} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(1)} GB`;
}

export function MaterialLibrary({ locale, materials, busy, onRegister, onDelete, onClassify }: LibraryProps) {
  const en = locale === "en";
  const [query, setQuery] = useState("");
  const [removing, setRemoving] = useState<string>();
  const selected = materials.find(file => file.id === removing);
  const term = query.trim().toLowerCase();
  const files = materials.filter(file => file.name.toLowerCase().includes(term)
    || file.projects.some(project => project.title.toLowerCase().includes(term)));
  const search = en ? "Search files or applications" : "搜索文件名或项目";
  const date = new Intl.DateTimeFormat(en ? "en-GB" : "zh-CN", { dateStyle: "medium" });

  return (
    <section className="border-b border-black/20 bg-white">
      <div className="editorial-band-inner !py-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            {en ? "Material records" : "材料记录"}
            <span className="ml-3 text-xl font-normal tabular-nums text-black/60">{materials.length}</span>
          </h2>
          <div className="flex min-w-0 flex-wrap gap-4 max-sm:w-full">
            {materials.length > 0 && <label className="flex min-h-11 min-w-0 items-center gap-2 border-b border-black/40 focus-within:border-black max-sm:w-full">
              <Search aria-hidden className="size-4 shrink-0" />
              <input type="search" aria-label={search} placeholder={search} value={query} onChange={event => setQuery(event.target.value)}
                className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-black/55 sm:w-60" />
            </label>}
            <label className="relative inline-flex min-h-11 cursor-pointer items-center gap-2 bg-[var(--color-ink)] px-5 text-sm font-semibold text-white hover:bg-black/80 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-black has-disabled:opacity-50">
              <FilePlus2 aria-hidden className="size-4" />{en ? "Register file" : "登记文件"}
              <input type="file" className="sr-only" disabled={busy}
                onChange={event => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (file) {
                    setQuery("");
                    void onRegister(file);
                  }
                }} />
            </label>
          </div>
        </div>
        <div className="mt-4 border-b border-black/25 pb-5 text-sm leading-6 text-black/70">
          <p>{en ? "We suggest a material type from the file name. You can change it below. Auto-reuse marks matching items as prepared across applications. Check the content against each call yourself."
            : "系统根据文件名识别材料类型，你可以手动更改。开启自动复用后，各申请中的同类材料会自动标为已准备。请自行核对内容是否符合项目要求。"}</p>
        </div>

        {!materials.length ? (
          <div className="py-12 text-center">
            <h3 className="text-xl font-semibold">{en ? "No material records yet" : "还没有登记材料"}</h3>
            <p className="mt-2 text-sm leading-6 text-black/65">{en ? "Files registered in your applications also appear here." : "在申请清单中登记的材料也会显示在这里。"}</p>
          </div>
        ) : !files.length ? (
          <p role="status" className="py-10">{en ? "No matching records." : "没有匹配的材料记录。"}
            <button type="button" onClick={() => setQuery("")} className="ml-2 min-h-11 underline underline-offset-4">{en ? "Clear search" : "清空搜索"}</button>
          </p>
        ) : files.map(file => (
          <article key={file.id} className="grid gap-3 border-b border-black/20 py-5 sm:grid-cols-2 sm:items-center sm:gap-x-6 lg:grid-cols-[1fr_13rem_1fr_auto]">
            <div className="flex min-w-0 gap-3">
              <FileText aria-hidden className="mt-1 size-5 shrink-0" />
              <div className="min-w-0">
                <h3 className="font-semibold [overflow-wrap:anywhere]">{file.name}</h3>
                <p className="mt-1 text-sm text-black/65">{fileSize(file.size)} · <time dateTime={file.created_at}>{date.format(new Date(file.created_at))}</time></p>
              </div>
            </div>
            <div className="flex min-w-0 flex-wrap items-center gap-x-4 text-sm sm:justify-self-start lg:block">
              <select aria-label={en ? "Material type" : "材料类型"} value={file.category ?? ""} disabled={busy}
                onChange={event => void onClassify(file, event.target.value || null, !!event.target.value)}
                className="h-11 w-40 max-w-full truncate border border-black/30 bg-transparent px-2 disabled:opacity-50 lg:w-full">
                <option value="">{en ? "Unclassified" : "未分类"}</option>
                {materialTypes.map(type => <option key={type.id} value={type.id}>{type[locale]}</option>)}
              </select>
              <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 has-disabled:opacity-60">
                <input type="checkbox" checked={file.reusable} disabled={busy || !file.category}
                  className="size-4 accent-black" onChange={event => void onClassify(file, file.category, event.target.checked)} />
                {en ? "Auto-reuse" : "自动复用"}
              </label>
            </div>
            <div className="min-w-0 text-sm leading-6 [overflow-wrap:anywhere]">
              {file.projects.length ? <>
                <p className="text-black/65">{en ? "Used in" : "关联项目"}</p>
                {file.projects.map(project => <Link key={project.slug} href={localizeHref(`/applications#${project.slug}`, locale)}
                  className="block w-fit py-1 underline underline-offset-4 hover:text-black/65">{project.title}</Link>)}
              </> : <p className="text-black/65">{en ? "Not linked to an application" : "暂未关联项目"}</p>}
            </div>
            <button type="button" onClick={() => setRemoving(file.id)} disabled={busy}
              className="inline-flex min-h-11 items-center gap-2 justify-self-start text-sm font-semibold text-red-800 hover:underline disabled:opacity-50">
              <Trash2 aria-hidden className="size-4" />{en ? "Delete record" : "删除记录"}
            </button>
          </article>
        ))}
      </div>
      {selected && <dialog ref={node => { if (node && !node.open) node.showModal(); }}
        onClose={() => setRemoving(undefined)} aria-labelledby="delete-material-title"
        className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md bg-[var(--color-paper)] p-6 text-[var(--color-ink)] backdrop:bg-black/45 sm:p-9">
        <h3 id="delete-material-title" className="text-2xl font-bold">{en ? "Delete this record?" : "确定删除这条材料记录？"}</h3>
        <p className="mt-4 font-semibold [overflow-wrap:anywhere]">{selected.name}</p>
        <p className="mt-2 text-sm leading-6">{en ? "This removes the record from your account. The original file stays on your device." : "仅删除账号中的记录，不影响设备上的原文件。"}</p>
        {selected.projects.length > 0 && <>
          <p className="mt-3 text-sm leading-6">
            {en ? "It will also be removed from these applications. Their progress may change." : "以下申请将同步移除这份材料，准备进度可能变化。"}
          </p>
          <ul className="mt-2 list-disc pl-5 text-sm leading-6 [overflow-wrap:anywhere]">
            {selected.projects.map(project => <li key={project.slug}>{project.title}</li>)}
          </ul>
        </>}
        <div className="mt-6 flex flex-wrap items-center gap-x-6 text-sm font-semibold">
          <button type="button" onClick={() => setRemoving(undefined)} className="min-h-11 hover:underline">{en ? "Cancel" : "取消"}</button>
          <button type="button" disabled={busy} onClick={() => { setRemoving(undefined); void onDelete(selected); }}
            className="min-h-11 bg-red-900 px-5 text-white hover:bg-red-800 disabled:opacity-50">
            {en ? "Confirm deletion" : "确认删除"}
          </button>
        </div>
      </dialog>}
    </section>
  );
}
