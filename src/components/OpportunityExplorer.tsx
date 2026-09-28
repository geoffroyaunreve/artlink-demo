"use client";

import { useMemo, useState } from "react";
import { Filter, Search, SlidersHorizontal } from "lucide-react";
import { OpportunityCard } from "@/components/OpportunityCard";
import type { Locale } from "@/i18n/config";
import { getOpportunityUiCopy } from "@/i18n/opportunities";
import {
  buildOpportunityFacets,
  defaultOpportunityFilters,
  filterOpportunities,
} from "@/modules/opportunities/filters";
import type {
  OpportunityFilters,
  OpportunityListItem,
} from "@/modules/opportunities/types";
import { cn } from "@/lib/utils";

type OpportunityExplorerProps = {
  opportunities: OpportunityListItem[];
  locale?: Locale;
};

type BooleanFilter = {
  key: keyof Pick<
    OpportunityFilters,
    | "noApplicationFee"
    | "accommodationProvided"
    | "stipendProvided"
    | "acceptsStudents"
    | "acceptsInternational"
  >;
  label: string;
};

export function OpportunityExplorer({
  opportunities,
  locale = "zh",
}: OpportunityExplorerProps) {
  const copy = getOpportunityUiCopy(locale);
  const [filters, setFilters] = useState(defaultOpportunityFilters);
  const facets = useMemo(() => buildOpportunityFacets(opportunities), [opportunities]);
  const filtered = useMemo(
    () => filterOpportunities(opportunities, filters),
    [filters, opportunities],
  );
  const booleanFilters: BooleanFilter[] = [
    { key: "noApplicationFee", label: copy.noApplicationFee },
    { key: "accommodationProvided", label: copy.accommodationProvided },
    { key: "stipendProvided", label: copy.stipendProvided },
    { key: "acceptsStudents", label: copy.students },
    { key: "acceptsInternational", label: copy.international },
  ];

  function updateFilter<Key extends keyof OpportunityFilters>(
    key: Key,
    value: OpportunityFilters[Key],
  ) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  return (
    <div>
      <section className="bg-[var(--color-paper)]">
        <div className="editorial-band-inner">
          <div className="flex flex-col gap-8 xl:flex-row xl:items-end">
            <div>
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-zinc-700">
                <SlidersHorizontal className="size-4" />
                {copy.filterEyebrow}
              </p>
              <h1 className="mt-5 max-w-4xl text-5xl font-bold leading-[1.05] tracking-tight sm:text-6xl">
                {copy.title}
              </h1>
              <p className="mt-5 max-w-2xl text-sm leading-7 text-zinc-700">
                {copy.description}
              </p>
            </div>

            <label className="relative ml-auto block w-full border-b border-black/40 xl:max-w-md">
              <Search className="pointer-events-none absolute left-0 top-1/2 size-4 -translate-y-1/2 text-zinc-700" />
              <input
                value={filters.query}
                onChange={(event) => updateFilter("query", event.target.value)}
                className="h-12 w-full bg-transparent pl-7 pr-2 text-sm text-zinc-950 outline-none placeholder:text-zinc-600"
                placeholder={copy.searchPlaceholder}
                aria-label={copy.searchPlaceholder}
              />
            </label>
          </div>

          <div className="mt-12 grid gap-4 border-t border-black/25 pt-7 sm:grid-cols-2 xl:grid-cols-4">
            <FilterSelect
              label={copy.category}
              value={filters.category}
              allLabel={copy.all}
              options={facets.categories}
              onChange={(value) => updateFilter("category", value as OpportunityFilters["category"])}
            />
            <FilterSelect
              label={copy.region}
              value={filters.region}
              allLabel={copy.all}
              options={facets.regions}
              onChange={(value) => updateFilter("region", value as OpportunityFilters["region"])}
            />
            <FilterSelect
              label={copy.country}
              value={filters.country}
              allLabel={copy.all}
              options={facets.countries}
              onChange={(value) => updateFilter("country", value)}
            />
            <FilterSelect
              label={copy.funding}
              value={filters.funding}
              allLabel={copy.all}
              options={facets.fundingTypes}
              onChange={(value) => updateFilter("funding", value as OpportunityFilters["funding"])}
            />
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            {booleanFilters.map((filter) => (
              <button
                key={filter.key}
                type="button"
                onClick={() => updateFilter(filter.key, !filters[filter.key])}
                aria-pressed={filters[filter.key]}
                className={cn(
                  "min-h-9 rounded-md border px-3 py-2 text-sm transition",
                  filters[filter.key]
                    ? "border-emerald-700 bg-emerald-50 text-emerald-800"
                    : "border-black/25 text-zinc-700 hover:border-black/60",
                )}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[var(--tone-paper-soft)]">
        <div className="editorial-band-inner">
          <div className="flex items-center justify-between border-b border-black/20 pb-5">
            <p className="text-sm font-semibold">
              {locale === "en"
                ? `${filtered.length} ${copy.resultSuffix}`
                : `共 ${filtered.length} ${copy.resultSuffix}`}
            </p>
            <p className="hidden items-center gap-2 text-sm text-zinc-600 sm:flex">
              <Filter className="size-4" />
              {copy.filtered}
            </p>
          </div>

          {filtered.length ? (
            <div className="mt-6 grid gap-x-7 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
              {filtered.map((opportunity) => (
                <OpportunityCard
                  key={opportunity.slug}
                  opportunity={opportunity}
                  compact
                  appearance="editorial"
                  className="h-full"
                  locale={locale}
                />
              ))}
            </div>
          ) : (
            <div className="py-16 text-center">
              <p className="text-2xl font-bold">{copy.emptyTitle}</p>
              <p className="mt-3 text-sm text-zinc-600">{copy.emptyDescription}</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

type FilterSelectProps = {
  label: string;
  value: string;
  allLabel: string;
  options: Array<{ code: string; label: string }>;
  onChange: (value: string) => void;
};

function FilterSelect({
  label,
  value,
  allLabel,
  options,
  onChange,
}: FilterSelectProps) {
  return (
    <label className="grid gap-2 text-xs font-semibold text-zinc-600">
      {label}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 border border-black/25 bg-transparent px-3 text-sm font-normal text-zinc-950 outline-none focus:border-zinc-950"
      >
        <option value="all">{allLabel}</option>
        {options.map((option) => (
          <option key={option.code} value={option.code}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
