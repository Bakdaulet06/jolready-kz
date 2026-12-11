// Right zone of the builder (design: «Панель свойств»). Shows the panel of the selected participant (looked up by
// kind in PANELS), the regulation panel of the selected approach, or the empty hint.
import type { ComponentType } from "react";
import Icon from "../../components/ui/Icon.tsx";
import { useT } from "../../i18n/useT.ts";
import type { ConstructorScene, Participant } from "../model/scene.ts";
import type { CanvasSelection } from "../render/ConstructorCanvas.tsx";
import type { EditorAction } from "./editorState.ts";
import { PANELS, type PanelProps } from "./panels/index.ts";
import RegulationPanel from "./panels/RegulationPanel.tsx";

export default function PropertiesPanel({
  scene,
  selection,
  dispatch,
  width = "lg:w-[300px]",
}: {
  scene: ConstructorScene;
  selection: CanvasSelection;
  dispatch: (a: EditorAction) => void;
  /** Width on large screens (the result view stacks it in its 340 px column). */
  width?: string;
}) {
  const { t } = useT();
  const p = selection?.kind === "participant" ? scene.participants.find((x) => x.id === selection.id) : undefined;
  const side = selection?.kind === "approach" ? selection.side : undefined;

  const title = p
    ? p.kind === "pedestrian"
      ? t("builder.props.titlePedestrian")
      : t(p.kind === "emergency" ? "builder.props.titleEmergency" : "builder.props.titleCar", { label: p.label })
    : side
      ? t("builder.props.titleApproach", { side: t(`builder.sideLong.${side}`) })
      : t("builder.props.nothing");
  const badge = p ? t("builder.props.selected") : side ? t("builder.props.approachSelected") : null;

  let body;
  if (p) {
    const Panel = PANELS[p.kind] as ComponentType<PanelProps<Participant>>;
    body = <Panel scene={scene} p={p} dispatch={dispatch} />;
  } else if (side) {
    body = <RegulationPanel scene={scene} side={side} dispatch={dispatch} />;
  } else {
    body = (
      <div className="flex flex-col gap-2 py-8 text-center">
        <Icon name="touch_app" size={28} className="text-light-on-surface-variant mx-auto" />
        <p className="font-body text-body-md text-light-on-surface-variant">{t("builder.props.empty")}</p>
      </div>
    );
  }

  return (
    <aside
      aria-label={t("builder.props.label")}
      className={`w-full ${width} shrink-0 rounded border border-light-outline-variant bg-light-surface-container-lowest p-4 flex flex-col gap-4`}
    >
      <div className="flex items-center justify-between gap-2 border-b border-light-outline-variant pb-3">
        <h2 className="font-headline text-title-md text-light-on-surface">{title}</h2>
        {badge && (
          <span className="px-2 py-0.5 rounded bg-warning-container border border-warning font-mono text-label-sm text-on-warning-container shrink-0">{badge}</span>
        )}
      </div>
      {body}
    </aside>
  );
}
