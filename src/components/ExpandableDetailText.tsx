"use client";

import { useId, useState } from "react";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import type { Locale } from "@/i18n/config";
import { getOpportunityUiCopy } from "@/i18n/opportunities";

const previewLength = 240;

export function ExpandableDetailText({
  text, locale, sourceUrl, className = "",
}: {
  text: string;
  locale: Locale;
  sourceUrl: string;
  className?: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  const copy = getOpportunityUiCopy(locale);
  const characters = Array.from(text);
  const collapsible = characters.length > previewLength;
  const incomplete = /(?:…|\.{3})(?:\s*(?:\n|$))/u.test(text);
  const prefix = characters.slice(0, previewLength).join("");
  const preview = prefix.replace(/\s+[^\s]*$/u, "");
  const cutoff = preview.length >= prefix.length * 0.8 ? preview : prefix;

  return (
    <div className={className}>
      <p id={id} className="whitespace-pre-line [overflow-wrap:anywhere]">
        {expanded || !collapsible ? text : cutoff.trimEnd() + "…"}
      </p>
      {collapsible && (
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={id}
          onClick={() => setExpanded((value) => !value)}
          className="mt-2 inline-flex min-h-10 items-center gap-2 text-xs font-semibold text-zinc-700 hover:text-zinc-950 hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          {expanded ? copy.collapseText : copy.expandText}
          <ChevronDown aria-hidden="true" className={`size-4 ${expanded ? "rotate-180" : ""}`} />
        </button>
      )}
      {incomplete && (expanded || !collapsible) && (
        <a href={sourceUrl} target="_blank" rel="noreferrer"
          className="flex min-h-10 w-fit items-center gap-1 text-xs font-semibold underline underline-offset-4">
          {copy.readSourceText}
          <ArrowUpRight aria-hidden="true" className="size-3.5" />
        </a>
      )}
    </div>
  );
}
