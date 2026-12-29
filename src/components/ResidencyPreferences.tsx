"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { FilterSelect } from "@/components/FilterSelect";
import { localizeHref, type Locale } from "@/i18n/config";
import { getOpportunityUiCopy } from "@/i18n/opportunities";
import { getPreferenceFacets } from "@/modules/opportunities/preferenceFacets";
import {
  emptyPreferences, hasPreferences, readPreferences, writePreferences, type Preferences,
} from "@/modules/opportunities/preferences";

type Facets = Awaited<ReturnType<typeof getPreferenceFacets>>;

export function ResidencyPreferences({ user, locale }: { user: User; locale: Locale }) {
  const en = locale === "en";
  const copy = getOpportunityUiCopy(locale);
  const router = useRouter();
  const [facets, setFacets] = useState<Facets | null>();
  const [attempt, setAttempt] = useState(0);
  const [stored, setStored] = useState(emptyPreferences);
  const [filters, setFilters] = useState(emptyPreferences);
  const [currency, setCurrency] = useState("USD");
  const [status, setStatus] = useState<"saving" | "saved" | "cleared" | "error">();
  const dirty = stored !== filters;

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    Promise.all([getPreferenceFacets(locale), readPreferences(user.id, signal)]).then(
      ([options, saved]) => {
        if (signal.aborted) return;
        setFacets(options);
        setStored(saved);
        setFilters(saved);
        setCurrency(saved.applicationFeeLimit?.currency ?? "USD");
      },
      () => { if (!signal.aborted) setFacets(null); },
    );
    return () => controller.abort();
  }, [locale, user.id, attempt]);

  function change(patch: Partial<Preferences>) {
    setFilters({ ...filters, ...patch });
    setStatus(undefined);
  }

  async function save(next: Preferences, apply = false) {
    setStatus("saving");
    try {
      if (next !== stored) await writePreferences(user.id, next);
      setStored(next);
      setFilters(next);
      if (!next.applicationFeeLimit) setCurrency("USD");
      setStatus(hasPreferences(next) ? "saved" : "cleared");
      if (apply) router.push(localizeHref("/opportunities?preferences=1", locale));
    } catch {
      setStatus("error");
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { submitter } = event.nativeEvent as SubmitEvent;
    void save(filters, submitter?.getAttribute("name") === "apply");
  }

  const amountLabel = en ? "Maximum application fee" : "申请费上限";
  const control = "h-11 w-full min-w-0 border border-black/25 bg-transparent px-3 text-base font-normal text-zinc-950 disabled:opacity-50";
  return (
    <section className="editorial-band-inner !py-10">
      <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{en ? "Residency preferences" : "驻留偏好"}</h2>
      <p className="mt-3 text-sm leading-6 text-black/70">
        {en ? "Save your filters and apply them whenever you browse residencies." : "保存常用的筛选条件，浏览驻留机会时可一键应用。"}
      </p>
      {facets === undefined ? (
        <p role="status" className="mt-6">{en ? "Loading preferences…" : "正在读取偏好…"}</p>
      ) : !facets ? (
        <p role="alert" className="mt-6">{en ? "Could not load preferences." : "偏好加载失败。"}
          <button type="button" className="ml-2 underline" onClick={() => { setFacets(undefined); setAttempt(value => value + 1); }}>{copy.tryAgain}</button>
        </p>
      ) : (
        <form onSubmit={submit} className="mt-8">
          <fieldset disabled={status === "saving"} className="min-w-0">
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {([
                ["category", facets.categories], ["discipline", facets.disciplines], ["region", facets.regions],
                ["country", facets.countries], ["funding", facets.fundingTypes],
              ] as const).map(([key, options]) => (
                <FilterSelect key={key} label={copy[key]} allLabel={copy.all} options={options}
                  value={filters[key]} onChange={value => change({ [key]: value })} />
              ))}
              <div className="grid grid-cols-[minmax(0,1fr)_6rem] gap-2 text-xs font-semibold text-zinc-600">
                <label className="grid gap-2">
                  {amountLabel}
                  <input className={control} type="number" inputMode="decimal" min="0" step="0.01" max="99999999.99"
                    disabled={filters.noApplicationFee} placeholder={en ? "No limit" : "不限"} value={filters.applicationFeeLimit?.amount ?? ""}
                    onChange={({ target }) => change({ applicationFeeLimit: target.value ? { amount: target.valueAsNumber, currency } : null })} />
                </label>
                <label className="grid gap-2">
                  {en ? "Currency" : "币种"}
                  <select className={control} disabled={filters.noApplicationFee} value={currency} onChange={({ target }) => {
                    setCurrency(target.value);
                    if (filters.applicationFeeLimit) change({ applicationFeeLimit: { ...filters.applicationFeeLimit, currency: target.value } });
                  }}>
                    {[...new Set([...facets.currencies, currency])].map(code => <option key={code}>{code}</option>)}
                  </select>
                </label>
              </div>
            </div>
            <p className="mt-4 text-sm leading-6 text-black/65">
              {en ? "A limit includes free applications and known fees in the selected currency only. Programme costs are separate."
                : "设置上限后，只显示免申请费或同币种且申请费不超过上限的项目。项目费另计。"}
            </p>
            <div className="mt-4 flex flex-wrap gap-x-7 text-sm">
              {(["noApplicationFee", "accommodationProvided", "stipendProvided"] as const).map(key => (
                <label key={key} className="flex min-h-11 cursor-pointer items-center gap-2">
                  <input type="checkbox" className="size-4 accent-black" checked={filters[key]} onChange={({ target }) => change(
                    key === "noApplicationFee" ? { noApplicationFee: target.checked, applicationFeeLimit: null } : { [key]: target.checked },
                  )} />
                  {copy[key]}
                </label>
              ))}
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-black/20 pt-6 text-sm font-semibold">
              <button type="submit" disabled={!dirty} className="min-h-11 bg-[var(--color-ink)] px-5 text-white disabled:opacity-50">
                {status === "saving" ? en ? "Saving…" : "保存中…" : en ? "Save preferences" : "保存偏好"}
              </button>
              <button type="submit" name="apply" disabled={!hasPreferences(filters)} className="min-h-11 border border-black/30 px-5 hover:border-black disabled:opacity-50">
                {dirty ? en ? "Save and apply" : "保存并应用" : en ? "Apply to residencies" : "应用到驻留机会"}
              </button>
              <button type="button" disabled={!dirty && !hasPreferences(stored)} className="min-h-11 hover:underline disabled:opacity-50" onClick={() => void save(emptyPreferences)}>
                {en ? "Clear preferences" : "清空偏好"}
              </button>
            </div>
          </fieldset>
          {status === "error" && <p role="alert" className="mt-3 text-sm text-red-800">{en ? "Could not save preferences. Try again." : "偏好未保存，请重试。"}</p>}
          {status === "saved" && <p role="status" className="mt-3 text-sm">{en ? "Preferences saved." : "偏好已保存。"}</p>}
          {status === "cleared" && <p role="status" className="mt-3 text-sm">{en ? "Preferences cleared." : "偏好已清空。"}</p>}
        </form>
      )}
    </section>
  );
}
