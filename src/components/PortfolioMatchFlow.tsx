"use client";

import { useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileText,
} from "lucide-react";
import { InfoDisclosure } from "@/components/InfoDisclosure";
import type { Locale } from "@/i18n/config";

type ArtistProfile = {
  artistSummary: string;
  disciplines: string[];
  mediums: string[];
  themes: string[];
  careerStage: string;
  preferredRegions: string[];
  budgetSensitivity: string;
  languages: string[];
  applicationStrengths: string[];
  possibleRisks: string[];
};

const sampleProfile: ArtistProfile = {
  artistSummary:
    "Emerging experimental artist working with installation, video, AI-assisted image systems, urban memory, and participatory research.",
  disciplines: [
    "experimental art",
    "new media art",
    "installation",
    "research-based practice",
  ],
  mediums: ["video", "installation", "AI", "sound", "interactive media"],
  themes: ["urban memory", "technology", "identity", "public space", "participation"],
  careerStage: "emerging",
  preferredRegions: ["Europe", "Asia"],
  budgetSensitivity: "high",
  languages: ["English", "Chinese"],
  applicationStrengths: [
    "Strong conceptual research direction",
    "Cross-media practice",
    "Clear connection between technology and social space",
  ],
  possibleRisks: [
    "May need a more concise artist statement",
    "Some residencies may require stronger exhibition history",
    "Budget and travel support should be checked carefully",
  ],
};

function PillList({ items }: { items: string[] }) {
  return (
    <div className="flex flex-wrap gap-y-1">
      {items.map((item) => (
        <span
          key={item}
          className="border border-black/15 px-3 py-1 text-sm font-semibold text-zinc-700"
        >
          {item}
        </span>
      ))}
    </div>
  );
}

export function PortfolioMatchFlow({ locale = "zh" }: { locale?: Locale }) {
  const copy = locale === "en" ? {
    title: "Explore a portfolio analysis example",
    explanation: "About the portfolio analysis example",
    description: "This preview uses a prewritten sample profile to illustrate the future matching workflow. Personal portfolio analysis is still in development.",
    sample: "View sample profile",
    matches: "View sample recommendations",
    generated: "Sample portfolio profile",
    waiting: "Portfolio analysis preview",
    waitingHelp: "Select the sample to explore the profile format and example recommendations.",
    profileLabel: "Illustrative artist profile",
  } : {
    title: "体验作品集分析示例",
    explanation: "作品集分析示例说明",
    description: "这里使用预先编写的示例画像展示未来的匹配流程。个人作品集分析仍在开发中。",
    sample: "查看样例作品集画像",
    matches: "查看示例推荐",
    generated: "示例作品集画像",
    waiting: "作品集分析预览",
    waitingHelp: "点击样例，查看艺术家画像格式和示例推荐。",
    profileLabel: "艺术家画像示例",
  };
  const [profile, setProfile] = useState<ArtistProfile | null>(null);

  return (
    <section className="border-t border-black/15 bg-white">
      <div className="editorial-band-inner">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div>
          <InfoDisclosure description={copy.description} label={copy.explanation}>
            <h2 className="text-4xl font-bold tracking-tight text-zinc-950 sm:text-5xl">
              {copy.title}
            </h2>
          </InfoDisclosure>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => setProfile(sampleProfile)}
              className="text-arrow-action text-zinc-950"
            >
              {copy.sample}
              <ArrowRight className="size-4" />
            </button>
            {profile ? (
              <a
                href="#match-recommendations"
                className="text-arrow-action text-zinc-950"
              >
                {copy.matches}
                <ArrowRight className="size-4" />
              </a>
            ) : null}
          </div>

        </div>

        <div className="border-t border-black/25 pt-8 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0" aria-live="polite">
          {profile ? (
            <div>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-1 size-6 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-zinc-500">
                    {copy.profileLabel}
                  </p>
                  <h3 className="mt-1 text-2xl font-semibold tracking-tight">
                    {copy.generated}
                  </h3>
                </div>
              </div>

              <p className="mt-5 text-sm leading-7 text-zinc-600">
                {profile.artistSummary}
              </p>

              <div className="mt-6 grid gap-4">
                <div>
                  <p className="mb-2 text-sm font-semibold text-zinc-950">Disciplines</p>
                  <PillList items={profile.disciplines} />
                </div>
                <div>
                  <p className="mb-2 text-sm font-semibold text-zinc-950">Mediums</p>
                  <PillList items={profile.mediums} />
                </div>
                <div>
                  <p className="mb-2 text-sm font-semibold text-zinc-950">Themes</p>
                  <PillList items={profile.themes} />
                </div>
              </div>

              <div className="mt-6 grid border-t border-black/25 sm:grid-cols-2">
                <div className="border-b border-black/15 py-4 pr-4 sm:border-r">
                  <p className="text-sm text-zinc-500">Career stage</p>
                  <p className="mt-2 font-semibold">{profile.careerStage}</p>
                </div>
                <div className="border-b border-black/15 py-4 sm:pl-4">
                  <p className="text-sm text-zinc-500">Budget sensitivity</p>
                  <p className="mt-2 font-semibold">{profile.budgetSensitivity}</p>
                </div>
                <div className="border-b border-black/15 py-4 pr-4 sm:border-r">
                  <p className="text-sm text-zinc-500">Preferred regions</p>
                  <p className="mt-2 font-semibold">
                    {profile.preferredRegions.join(" / ")}
                  </p>
                </div>
                <div className="border-b border-black/15 py-4 sm:pl-4">
                  <p className="text-sm text-zinc-500">Languages</p>
                  <p className="mt-2 font-semibold">{profile.languages.join(" / ")}</p>
                </div>
              </div>

              <div className="mt-6 grid lg:grid-cols-2">
                <div className="border-t border-black/15 p-5">
                  <p className="font-semibold text-zinc-950">Application strengths</p>
                  <ul className="mt-3 space-y-2 text-sm leading-6 text-zinc-700">
                    {profile.applicationStrengths.map((item) => (
                      <li key={item} className="flex gap-2">
                        <CheckCircle2 className="mt-1 size-4 shrink-0" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="border-t border-black/15 p-5">
                  <p className="font-semibold text-zinc-950">Possible risks</p>
                  <ul className="mt-3 space-y-2 text-sm leading-6 text-zinc-700">
                    {profile.possibleRisks.map((item) => (
                      <li key={item} className="flex gap-2">
                        <AlertCircle className="mt-1 size-4 shrink-0" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex min-h-96 flex-col items-center justify-center text-center">
              <FileText className="size-10 text-zinc-400" />
              <p className="mt-5 text-lg font-semibold">{copy.waiting}</p>
              <p className="mt-2 max-w-sm text-sm leading-6 text-zinc-500">
                {copy.waitingHelp}
              </p>
            </div>
          )}
        </div>
      </div>
      </div>
    </section>
  );
}
