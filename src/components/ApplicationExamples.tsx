"use client";

import { useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { Locale } from "@/i18n/config";
import { applicationExamples } from "@/modules/applications/examples";
import { withCustomItems } from "@/modules/applications/groups";
import { ApplicationChecklist } from "./ApplicationChecklist";

export function ApplicationExamples({ locale }: { locale: Locale }) {
  const en = locale === "en";
  return (
    <section id="examples" className="scroll-mt-16 border-y border-black/20 bg-[var(--tone-mist-pale)]">
      <div className="editorial-band-inner !py-10">
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{en ? "Try a sample checklist" : "试用示例清单"}</h2>
        <p className="mt-3 mb-6 text-sm leading-6 text-zinc-700">
          {en ? "Both residencies are fictional. Add items or tick them off to see progress change. Changes reset on refresh and never sync to your account."
            : "以下两个项目均为虚构。展开后可以试着添加条目、勾选事项，看看进度如何变化。操作不会写入账号，刷新后还原。"}
        </p>
        {applicationExamples.map((example, index) => (
          <ExampleProject key={example.id} example={example} number={index + 1} locale={locale} />
        ))}
      </div>
    </section>
  );
}

function ExampleProject({ example, number, locale }: {
  example: typeof applicationExamples[number]; number: number; locale: Locale;
}) {
  const en = locale === "en";
  const [expanded, setExpanded] = useState(false);
  const [groups, setGroups] = useState(example.groups);
  const [steps, setSteps] = useState(example.steps);
  const nextId = useRef(0);

  return (
    <section id={`example-${example.id}`} className="border-t border-black/25 last:border-b">
      <h3>
        <button type="button" className="flex w-full items-center justify-between gap-4 py-5 text-left hover:underline"
          aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          <span className="flex flex-col items-start gap-x-5 gap-y-2 sm:flex-row sm:items-center">
            <span className="bg-[var(--color-mist)] px-3 py-1 text-xs font-bold">{en ? "Sample project" : "示例项目"} 0{number}</span>
            <span className="text-xl font-semibold">{example.title[locale]}</span>
          </span>
          <ChevronDown aria-hidden className={`size-5 shrink-0 ${expanded ? "rotate-180" : ""}`} />
        </button>
      </h3>
      {expanded && <div className="pb-8">
        <p className="max-w-3xl text-sm leading-6 text-zinc-700">{example.description[locale]}</p>
        <ApplicationChecklist locale={locale} groups={groups} steps={steps} busy={false} attachments={[]}
          onStep={(item_id, state) => {
            const other = steps.filter(step => step.item_id !== item_id);
            setSteps(state ? [...other, { item_id, state }] : other);
          }}
          onAdd={item => {
            setGroups(withCustomItems(groups, [{ ...item, item_id: `custom-${nextId.current++}` }]));
            return true;
          }}
          onRemove={id => {
            setSteps(steps.filter(step => step.item_id !== id));
            setGroups(groups.map(group => ({ ...group, items: group.items.filter(item => item.id !== id) }))
              .filter(group => group.items.length));
          }}
        />
      </div>}
    </section>
  );
}
