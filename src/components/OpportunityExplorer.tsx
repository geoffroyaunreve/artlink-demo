"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import { InfoDisclosure } from "@/components/InfoDisclosure";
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
  const catalogRef = useRef<HTMLDivElement>(null);

  // Keep result order and pack each card into the first available column.
  // Re-measure when content or column widths change, including after filtering.
  useLayoutEffect(() => {
    const catalog = catalogRef.current;
    if (!catalog) return;
    const cards = Array.from(catalog.querySelectorAll<HTMLElement>(":scope > article"));
    const layout = () => {
      const style = getComputedStyle(catalog);
      const widths = style.gridTemplateColumns.split(" ").map(Number.parseFloat);
      const columnGap = Number.parseFloat(style.columnGap);
      const rowGap = Number.parseFloat(style.getPropertyValue("--catalog-row-gap"));
      const bottoms = widths.map(() => 0);
      const lefts = widths.map((_, index) => widths.slice(0, index).reduce((sum, width) => sum + width + columnGap, 0));
      catalog.dataset.masonry = "true";
      // Equal grid tracks let all cards be measured before positioning them.
      for (const card of cards) card.style.width = `${widths[0]}px`;
      const heights = cards.map((card) => card.getBoundingClientRect().height);
      cards.forEach((card, index) => {
        const column = bottoms.indexOf(Math.min(...bottoms));
        card.style.left = `${lefts[column]}px`;
        card.style.top = `${bottoms[column]}px`;
        bottoms[column] += heights[index] + rowGap;
      });
      catalog.style.height = `${Math.max(...bottoms) - rowGap}px`;
    };
    layout();
    const observer = new ResizeObserver(layout);
    observer.observe(catalog);
    cards.forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, [filtered]);

  const booleanFilters: BooleanFilter[] = [
    { key: "noApplicationFee", label: copy.noApplicationFee },
    { key: "accommodationProvided", label: copy.accommodationProvided },
    { key: "stipendProvided", label: copy.stipendProvided },
    { key: "acceptsStudents", label: copy.students },
    { key: "acceptsInternational", label: copy.international },
  ];
  const advancedFilterCount = Number(filters.country !== "all")
    + Number(filters.funding !== "all")
    + Number(filters.verification !== "all")
    + booleanFilters.filter((filter) => filters[filter.key]).length;

  function updateFilter<Key extends keyof OpportunityFilters>(
    key: Key,
    value: OpportunityFilters[Key],
  ) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  return (
    <div>
      <section className="bg-[var(--color-paper)]">
        <div className="editorial-band-inner !pb-8 lg:!pb-10">
          <InfoDisclosure description={copy.description} label={copy.catalogExplanation}>
            <h1 className="max-w-4xl text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl">
              {copy.title}
            </h1>
          </InfoDisclosure>

          <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-[minmax(0,1.5fr)_repeat(3,minmax(0,1fr))] xl:items-end">
            <label className="relative block w-full">
              <Search className="pointer-events-none absolute left-0 top-1/2 size-4 -translate-y-1/2 text-zinc-700" />
              <input
                value={filters.query}
                onChange={(event) => updateFilter("query", event.target.value)}
                className="h-11 w-full border-b border-black/30 bg-transparent pl-7 pr-2 text-sm text-zinc-950 outline-none focus:border-zinc-950 placeholder:text-zinc-600"
                placeholder={copy.searchPlaceholder}
                aria-label={copy.searchPlaceholder}
              />
            </label>
            <FilterSelect
              label={copy.category}
              value={filters.category}
              allLabel={copy.all}
              options={facets.categories}
              onChange={(value) => updateFilter("category", value as OpportunityFilters["category"])}
            />
            <FilterSelect
              label={copy.discipline}
              value={filters.discipline}
              allLabel={copy.all}
              options={facets.disciplines}
              onChange={(value) => updateFilter("discipline", value)}
            />
            <FilterSelect
              label={copy.region}
              value={filters.region}
              allLabel={copy.all}
              options={facets.regions}
              onChange={(value) => updateFilter("region", value as OpportunityFilters["region"])}
            />
          </div>

          <details className="group mt-5 border-t border-black/20 pt-4">
            <summary className="flex w-fit cursor-pointer list-none items-center gap-2 text-sm font-semibold text-zinc-800 marker:content-none">
              {copy.moreFilters}{advancedFilterCount > 0 ? ` · ${advancedFilterCount}` : ""}
              <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:max-w-3xl">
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
              <FilterSelect
                label={copy.verification}
                value={filters.verification}
                allLabel={copy.all}
                options={[
                  { code: "source_listed", label: copy.sourceListed },
                  { code: "verified", label: copy.officiallyVerified },
                ]}
                onChange={(value) => updateFilter("verification", value as OpportunityFilters["verification"])}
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
          </details>
        </div>
      </section>

      <section className="bg-[var(--tone-paper-soft)]">
        <div className="editorial-band-inner !pt-8 lg:!pt-10">
          <div className="flex items-center justify-between border-b border-black/20 pb-5">
            <p className="text-sm font-semibold">
              {locale === "en"
                ? `${filtered.length} ${copy.resultSuffix}`
                : `共 ${filtered.length} ${copy.resultSuffix}`}
            </p>
          </div>

          {filtered.length ? (
            <div ref={catalogRef} className="opportunity-catalog-grid mt-6 grid grid-cols-2 items-start gap-x-2.5 sm:gap-x-6 min-[900px]:grid-cols-3 min-[1160px]:grid-cols-4">
              {filtered.map((opportunity) => (
                <OpportunityCard
                  key={opportunity.slug}
                  opportunity={opportunity}
                  compact
                  responsiveCatalog
                  appearance="editorial"
                  locale={locale}
                />
              ))}
            </div>
          ) : (
            <div className="py-16 text-center">
              <p className="text-2xl font-bold">{opportunities.length ? copy.emptyTitle : copy.emptyCatalogTitle}</p>
              <p className="mt-3 text-sm text-zinc-600">{opportunities.length ? copy.emptyDescription : copy.emptyCatalogDescription}</p>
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
        aria-label={label}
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
