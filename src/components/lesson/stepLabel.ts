import type { L10n, Step } from "../../types.ts";

type T = (key: string, vars?: Record<string, string | number>) => string;
type Pick = (field: L10n | undefined) => string;

/** "Верно / Неверно", "Найди нарушителя"… The theory step adds its title in the outline ("Теория: Помеха справа"). */
export function stepLabel(step: Step, t: T, pick: Pick, withTitle = false): string {
  if (step.type === "theory" && withTitle) return t("outline.theoryTitle", { title: pick(step.title) });
  return t(`stepTypes.${step.type}`);
}
