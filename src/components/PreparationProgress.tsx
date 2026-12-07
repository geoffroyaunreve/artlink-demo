import type { Locale } from "@/i18n/config";
import { getPreparationProgress, type PreparationStep } from "@/legacy/applications/preparation";

function completedStepsLabel(completed: number, total: number, locale: Locale) {
  return locale === "en" ? `${completed} / ${total} steps completed` : `已完成 ${completed} / ${total} 步`;
}

type PreparationProgressProps = {
  steps: PreparationStep[];
  locale: Locale;
};

export function PreparationProgress({ steps, locale, prominent = false }: PreparationProgressProps & {
  prominent?: boolean;
}) {
  const progress = getPreparationProgress(steps);
  const label = locale === "en" ? "Preparation progress" : "准备进度";

  return (
    <div className="mt-8">
      {prominent ? (
        <div className="mb-4">
          <p className="text-xs font-bold text-zinc-500">{label}</p>
          <p className="mt-1 text-5xl font-bold tabular-nums tracking-tight">{progress.percentage}%</p>
        </div>
      ) : null}
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress.percentage}
        aria-valuetext={completedStepsLabel(progress.completed, progress.total, locale)}
        className="h-6 bg-black/10"
      >
        <div className="h-full bg-[var(--color-ink)]" style={{ width: `${progress.percentage}%` }} />
      </div>
      {!prominent ? (
        <p className="mt-3 text-xs leading-5 text-zinc-700">
          {label} <span className="font-semibold tabular-nums">{progress.percentage}%</span>
        </p>
      ) : null}
    </div>
  );
}

export function MaterialPreparationProgress({ name, note, steps, locale }: PreparationProgressProps & {
  name: string;
  note: string;
}) {
  const progress = getPreparationProgress(steps);
  const completedLabel = completedStepsLabel(progress.completed, progress.total, locale);

  return (
    <>
      <div className="flex justify-between gap-3 text-sm font-semibold">
        <span className="min-w-0 break-words">{name}</span>
        <span className="shrink-0 text-xs font-medium tabular-nums">{completedLabel}</span>
      </div>
      <div
        role="progressbar"
        aria-label={name}
        aria-valuemin={0}
        aria-valuemax={progress.total}
        aria-valuenow={progress.completed}
        aria-valuetext={completedLabel}
        className="mt-4 flex gap-1.5"
      >
        {steps.map((step) => (
          <span
            key={step.nameEn}
            title={locale === "en" ? step.nameEn : step.nameZh}
            aria-hidden="true"
            className={`h-1.5 flex-1 ${step.completed ? "bg-[var(--color-ink)]" : "bg-black/15"}`}
          />
        ))}
      </div>
      <p className="mt-3 text-xs leading-5 text-zinc-700">{note}</p>
    </>
  );
}
