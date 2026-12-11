import { useT } from "../../i18n/useT.ts";
import type { ConstructorScene } from "../model/scene.ts";
import { junctionSummary } from "./rows.ts";

/** «Регулируемый перекрёсток» / «Нерегулируемый перекрёсток · Главная дорога (В–З)» / «Равнозначный перекрёсток». */
export function useJunctionText(scene: ConstructorScene): string {
  const { t } = useT();
  const summary = junctionSummary(scene);
  if (summary.kind === "lights") return t("builder.solve.lights");
  if (summary.kind === "equal") return t("builder.solve.equal");
  const sides = summary.main.map((s) => t(`builder.sideShort.${s}`)).join("–");
  return `${t("builder.solve.unregulated")} · ${t("builder.solve.mainRoad", { sides })}`;
}
