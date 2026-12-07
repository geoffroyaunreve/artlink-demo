export type PreparationStep = {
  nameZh: string;
  nameEn: string;
  completed: boolean;
};

export function getPreparationProgress(steps: readonly Pick<PreparationStep, "completed">[]) {
  const completed = steps.filter((step) => step.completed).length;
  const total = steps.length;

  return { completed, total, percentage: total ? Math.round(completed / total * 100) : 0 };
}
