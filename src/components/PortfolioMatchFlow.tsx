"use client";

import { useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileText,
  Loader2,
  Sparkles,
  Upload,
} from "lucide-react";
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

const maxFileSize = 10 * 1024 * 1024;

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

function formatFileSize(size: number) {
  return `${(size / 1024 / 1024).toFixed(1)} MB`;
}

function isPdf(file: File) {
  return file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
}

function PillList({ items }: { items: string[] }) {
  return (
    <div className="flex flex-wrap gap-y-1">
      {items.map((item) => (
        <span
          key={item}
          className="bg-[var(--color-paper)] px-3 py-1 text-sm font-semibold text-zinc-700"
        >
          {item}
        </span>
      ))}
    </div>
  );
}

export function PortfolioMatchFlow({ locale = "zh" }: { locale?: Locale }) {
  const copy = locale === "en" ? {
    title: "Upload your portfolio to build a matching profile",
    description: "This is a front-end demo: your file is not uploaded and no live AI service is called. The interface simulates extracting media, themes, career stage, budget sensitivity and application risks.",
    upload: "Upload Portfolio PDF",
    uploadHelp: "PDF only, up to 10MB. Used to demonstrate the analysis flow.",
    sample: "Try a sample portfolio",
    matches: "Find my matches",
    pdfError: "Please upload a portfolio as a PDF.",
    sizeError: "The file must be no larger than 10MB.",
    analyzing: "Analysing your portfolio",
    analyzingHelp: "Simulating the identification of media, themes, career stage, language skills and budget risks.",
    generated: "Portfolio profile ready",
    waiting: "Waiting for a portfolio",
    waitingHelp: "Upload a PDF or use the sample portfolio to see a simulated artist profile here.",
  } : {
    title: "上传作品集，生成匹配画像",
    description: "当前为前端演示：不会上传文件到服务器，也不会调用真实 AI。系统会模拟从作品集里提取媒介、主题、阶段、预算敏感度和申请风险。",
    upload: "上传 Portfolio PDF",
    uploadHelp: "仅支持 PDF，最大 10MB。用于演示解析流程。",
    sample: "使用样例作品集",
    matches: "查看我的匹配",
    pdfError: "请上传 PDF 格式的作品集文件。",
    sizeError: "文件大小不能超过 10MB。",
    analyzing: "正在解析作品集",
    analyzingHelp: "正在模拟识别媒介、主题、申请阶段、语言能力与预算风险。",
    generated: "作品集画像已生成",
    waiting: "等待作品集",
    waitingHelp: "上传 PDF 或使用样例作品集后，这里会显示模拟提取出的艺术家画像。",
  };
  const [profile, setProfile] = useState<ArtistProfile | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState("");
  const [sourceLabel, setSourceLabel] = useState("");
  const timerRef = useRef<number | null>(null);

  function startAnalysis(label: string) {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
    }

    setError("");
    setSourceLabel(label);
    setProfile(null);
    setIsAnalyzing(true);

    timerRef.current = window.setTimeout(() => {
      setProfile(sampleProfile);
      setIsAnalyzing(false);
    }, 900);
  }

  function handleFile(file: File | undefined) {
    if (!file) {
      return;
    }

    if (!isPdf(file)) {
      setProfile(null);
      setSourceLabel("");
      setError(copy.pdfError);
      return;
    }

    if (file.size > maxFileSize) {
      setProfile(null);
      setSourceLabel("");
      setError(copy.sizeError);
      return;
    }

    startAnalysis(`${file.name} · ${formatFileSize(file.size)}`);
  }

  return (
    <section className="border-t border-black/25 bg-[var(--color-clay)]">
      <div className="editorial-band-inner">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div>
          <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-zinc-700">
            <Sparkles className="size-4" />
            Portfolio matching
          </p>
          <h2 className="mt-5 text-4xl font-bold tracking-tight text-zinc-950 sm:text-5xl">
            {copy.title}
          </h2>
          <p className="mt-5 max-w-xl text-sm leading-7 text-zinc-600">
            {copy.description}
          </p>

          <label className="mt-8 flex min-h-48 cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-black/35 bg-white/30 p-6 text-center transition hover:border-black/60 hover:bg-white/50">
            <Upload className="size-8 text-zinc-500" />
            <span className="mt-4 text-base font-semibold text-zinc-950">
              {copy.upload}
            </span>
            <span className="mt-2 text-sm leading-6 text-zinc-500">
              {copy.uploadHelp}
            </span>
            <input
              type="file"
              accept="application/pdf,.pdf"
              className="sr-only"
              onChange={(event) => handleFile(event.target.files?.[0])}
            />
          </label>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => startAnalysis("Sample portfolio · demo PDF")}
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

          {error ? (
            <p
              className="mt-4 flex items-center gap-2 bg-[var(--color-clay)] p-3 text-sm text-red-950"
              role="alert"
            >
              <AlertCircle className="size-4 shrink-0" />
              {error}
            </p>
          ) : null}

          {sourceLabel ? (
            <p className="mt-4 flex items-center gap-2 text-sm text-zinc-500">
              <FileText className="size-4" />
              {sourceLabel}
            </p>
          ) : null}
        </div>

        <div className="border-t border-black/25 pt-8 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0" aria-live="polite">
          {isAnalyzing ? (
            <div className="flex min-h-96 flex-col items-center justify-center text-center">
              <Loader2 className="size-9 animate-spin text-zinc-950" />
              <p className="mt-5 text-lg font-semibold">{copy.analyzing}</p>
              <p className="mt-2 max-w-sm text-sm leading-6 text-zinc-500">
                {copy.analyzingHelp}
              </p>
            </div>
          ) : profile ? (
            <div>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-1 size-6 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-zinc-500">
                    Mock Artist Profile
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
                <div className="bg-[var(--color-mist)] p-5">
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
                <div className="bg-[var(--color-sand)] p-5">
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
