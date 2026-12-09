// Left zone of the builder (design: «Палитра объектов»): junction type, participants, regulation, presets.
// Participants: click = add to the selected / first free approach; drag = drop on an approach.
// Regulation: click = apply to the selected approach (or the selected participant's approach); drag = drop on one.
import type { DragEvent, ReactNode } from "react";
import Icon from "../../components/ui/Icon.tsx";
import { useT } from "../../i18n/useT.ts";
import { PRESETS, type Preset } from "../model/presets.ts";
import { canonical, type ConstructorScene } from "../model/scene.ts";
import type { CanvasSelection } from "../render/ConstructorCanvas.tsx";
import type { EditorAction } from "./editorState.ts";
import { DRAG_MIME, encodeTool, regulationAction, targetSide, type RegulationTool, type Tool } from "./tools.ts";

const ITEM =
  "min-w-0 flex items-center gap-1.5 px-2 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low font-label text-label-sm text-light-on-surface text-left transition-colors duration-state-change disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-light-surface-container-lowest";
const ACTIVE = "min-w-0 flex items-center gap-1.5 px-2 py-2 rounded border border-warning bg-warning-container text-on-warning-container font-label text-label-sm text-left transition-colors duration-state-change";
const SECTION_LABEL = "font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider";

type Props = {
  scene: ConstructorScene;
  selection: CanvasSelection;
  dispatch: (a: EditorAction) => void;
  onDragTool: (tool: Tool | null) => void;
};

const sameScene = (a: ConstructorScene, b: ConstructorScene) => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));

export default function Palette({ scene, selection, dispatch, onDragTool }: Props) {
  const { t, pick } = useT();
  const target = targetSide(scene, selection);
  const activePreset = PRESETS.find((p) => sameScene(p.scene, scene))?.id;

  const drag = (tool: Tool) => ({
    draggable: true,
    onDragStart: (e: DragEvent) => {
      e.dataTransfer.setData(DRAG_MIME, encodeTool(tool));
      e.dataTransfer.effectAllowed = "copy";
      onDragTool(tool);
    },
    onDragEnd: () => onDragTool(null),
  });

  const participant = (kind: Extract<Tool, { type: "add" }>["kind"], icon: ReactNode, label: string) => (
    <button type="button" className={ITEM} onClick={() => dispatch({ type: "add", kind })} title={t("builder.palette.dragHint")} {...drag({ type: "add", kind })}>
      {icon}
      <span className="truncate">{label}</span>
    </button>
  );

  const regulation = (tool: RegulationTool, icon: ReactNode, label: string) => (
    <button
      type="button"
      className={`${ITEM} ${target ? "" : "opacity-60"}`}
      // Without a target a click has nowhere to go, but the item can still be dragged onto an approach.
      aria-disabled={!target}
      onClick={() => target && dispatch(regulationAction(scene, target, tool))}
      title={t("builder.palette.dragHint")}
      {...drag({ type: "regulate", tool })}
    >
      {icon}
      <span className="leading-tight truncate">{label}</span>
    </button>
  );

  const loadPreset = (p: Preset) => dispatch({ type: "load", scene: p.scene });

  return (
    <aside
      aria-label={t("builder.palette.label")}
      className="w-full lg:w-[232px] shrink-0 rounded border border-light-outline-variant bg-light-surface-container-lowest p-3 flex flex-col gap-4"
    >
      <section className="flex flex-col gap-2">
        <span className={SECTION_LABEL}>{t("builder.palette.junction")}</span>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            aria-pressed={scene.layout.type === "cross"}
            className={scene.layout.type === "cross" ? ACTIVE : ITEM}
            onClick={() => dispatch({ type: "setLayoutType", layoutType: "cross" })}
          >
            <Icon name="add_road" size={16} className="shrink-0" />
            <span>{t("builder.palette.cross")}</span>
          </button>
          <div className="flex items-center gap-1 min-w-0">
            <button
              type="button"
              aria-pressed={scene.layout.type === "T"}
              className={`flex-1 ${scene.layout.type === "T" ? ACTIVE : ITEM}`}
              onClick={() => dispatch({ type: "setLayoutType", layoutType: "T" })}
            >
              <Icon name="call_split" size={15} className="shrink-0" />
              <span className="truncate">{t("builder.palette.tee")}</span>
            </button>
            <button
              type="button"
              title={t("builder.palette.rotate")}
              aria-label={t("builder.palette.rotate")}
              disabled={scene.layout.type !== "T"}
              onClick={() => dispatch({ type: "rotate" })}
              className="p-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low text-light-on-surface-variant shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Icon name="rotate_right" size={16} />
            </button>
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-2 pt-3 border-t border-light-outline-variant">
        <span className={SECTION_LABEL}>{t("builder.palette.participants")}</span>
        <div className="grid grid-cols-2 gap-1.5">
          {participant("car", <Icon name="directions_car" size={16} className="text-light-on-surface-variant shrink-0" />, t("builder.palette.car"))}
          {participant("me", <Icon name="directions_car" size={16} className="text-warning shrink-0" />, t("builder.palette.me"))}
          {participant("emergency", <Icon name="local_police" size={15} className="text-light-primary shrink-0" />, t("builder.palette.emergency"))}
          {participant("pedestrian", <Icon name="directions_walk" size={16} className="text-light-on-surface-variant shrink-0" />, t("builder.palette.pedestrian"))}
          <button
            type="button"
            disabled
            className="col-span-2 flex items-center justify-between px-2.5 py-2 rounded border border-light-outline-variant bg-light-surface-container-low cursor-not-allowed font-label text-label-sm text-light-on-surface-variant"
          >
            <span className="flex items-center gap-1.5">
              <Icon name="tram" size={16} />
              <span>{t("builder.palette.tram")}</span>
            </span>
            <span className="px-1.5 py-0.5 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant text-[10px] font-mono">
              {t("builder.palette.soon")}
            </span>
          </button>
        </div>
      </section>

      <section className="flex flex-col gap-2 pt-3 border-t border-light-outline-variant">
        <span className={SECTION_LABEL}>{t("builder.palette.regulation")}</span>
        <div className="grid grid-cols-2 gap-1.5">
          {regulation("main", <span className="w-3.5 h-3.5 rotate-45 border border-light-on-surface bg-warning-container shrink-0" aria-hidden />, t("builder.palette.main"))}
          {regulation("yield", <Icon name="change_history" size={16} className="text-light-primary shrink-0" />, t("builder.palette.yield"))}
          {regulation("stop", <Icon name="circle" size={16} className="text-light-primary shrink-0" />, t("builder.palette.stop"))}
          {regulation("plate", <Icon name="turn_right" size={16} className="text-light-on-surface-variant shrink-0" />, t("builder.palette.plate"))}
          {regulation("light", <Icon name="traffic" size={16} className="text-light-on-surface-variant shrink-0" />, t("builder.palette.light"))}
          {regulation("crosswalk", <Icon name="circle" size={16} className="text-light-on-surface-variant shrink-0" />, t("builder.palette.crosswalk"))}
        </div>
        {!target && <p className="font-body text-body-sm text-light-on-surface-variant">{t("builder.palette.regulationHint")}</p>}
      </section>

      <section className="flex flex-col gap-1.5 pt-3 border-t border-light-outline-variant">
        <span className={SECTION_LABEL}>{t("builder.presets")}</span>
        {PRESETS.map((p) => {
          const active = p.id === activePreset;
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={active}
              onClick={() => loadPreset(p)}
              className={`w-full text-left px-2.5 py-2 rounded border font-label text-label-sm flex items-center justify-between gap-1.5 transition-colors duration-state-change ${
                active
                  ? "border-warning bg-warning-container text-on-warning-container"
                  : "border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low text-light-on-surface"
              }`}
            >
              <span>{pick(p.title)}</span>
              {p.real && (
                <span className="px-1.5 py-0.5 rounded bg-light-surface-container font-mono text-[10px] text-light-on-surface-variant shrink-0">{t("builder.almaty")}</span>
              )}
            </button>
          );
        })}
      </section>
    </aside>
  );
}
