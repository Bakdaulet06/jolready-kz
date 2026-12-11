// «Свободный» mode on phones and tablets (design tpl-builder-mobile): compact header with icon actions,
// full-width canvas, tabs «Добавить / Свойства / Порядок», and a sticky «Решить» bar that opens «Порядок».
// «Порядок» shows the solved order live (it re-solves on every change) with the player driving the canvas.
import { useMemo, useRef, useState } from "react";
import Icon from "../../components/ui/Icon.tsx";
import { useT } from "../../i18n/useT.ts";
import type { EditorAction, EditorState } from "../editor/editorState.ts";
import Palette from "../editor/Palette.tsx";
import PropertiesPanel from "../editor/PropertiesPanel.tsx";
import PlayerControls from "../player/PlayerControls.tsx";
import { buildTimeline, posesAt } from "../player/timeline.ts";
import { usePlayer } from "../player/usePlayer.ts";
import ConstructorCanvas from "../render/ConstructorCanvas.tsx";
import MessagePanel from "../result/MessagePanel.tsx";
import OrderPanel from "../result/OrderPanel.tsx";
import { badgesOf, highlightOf, participantCount, resultRows } from "../result/rows.ts";
import { solve } from "../solver/index.ts";
import ModeToggle from "./ModeToggle.tsx";

type Tab = "add" | "props" | "order";
const TABS: Tab[] = ["add", "props", "order"];

const ICON_BUTTON =
  "p-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant disabled:opacity-40 disabled:cursor-not-allowed";

type Props = { state: EditorState; dispatch: (a: EditorAction) => void; onShare: () => void };

export default function MobileFreeMode({ state, dispatch, onShare }: Props) {
  const { t } = useT();
  const { scene, selection } = state;
  const [tab, setTab] = useState<Tab>(selection ? "props" : "add");
  const canvasRef = useRef<HTMLDivElement>(null);

  const result = useMemo(() => solve(scene), [scene]);
  const rows = useMemo(() => resultRows(scene, result), [scene, result]);
  const timeline = useMemo(() => (result.ok ? buildTimeline(scene, result.steps.map((s) => s.participants)) : null), [scene, result]);
  const player = usePlayer(timeline);

  const ordering = tab === "order";
  const open = (next: Tab) => {
    if (next !== "order") player.pause();
    setTab(next);
  };
  const select = (selectionNext: EditorState["selection"]) => {
    dispatch({ type: "select", selection: selectionNext });
    open("props");
  };
  const activeIds = ordering && result.ok ? (rows[player.active]?.participants.map((p) => p.id) ?? []) : undefined;

  return (
    <main className="flex-1 min-w-0 flex flex-col">
      <header className="px-4 py-3 border-b border-light-outline-variant flex items-center justify-between gap-2">
        <h1 className="font-headline text-title-md text-light-on-surface">{t("nav.builder")}</h1>
        <div className="flex items-center gap-1">
          <button type="button" aria-label={t("builder.toolbar.undo")} title={t("builder.toolbar.undo")} disabled={state.past.length === 0} onClick={() => dispatch({ type: "undo" })} className={ICON_BUTTON}>
            <Icon name="undo" size={18} />
          </button>
          <button type="button" aria-label={t("builder.toolbar.redo")} title={t("builder.toolbar.redo")} disabled={state.future.length === 0} onClick={() => dispatch({ type: "redo" })} className={ICON_BUTTON}>
            <Icon name="redo" size={18} />
          </button>
          <button type="button" aria-label={t("builder.toolbar.clear")} title={t("builder.toolbar.clear")} onClick={() => dispatch({ type: "clear" })} className={ICON_BUTTON}>
            <Icon name="delete_sweep" size={18} />
          </button>
          <button type="button" aria-label={t("builder.share.button")} title={t("builder.share.button")} onClick={onShare} className={ICON_BUTTON}>
            <Icon name="share" size={18} />
          </button>
        </div>
      </header>

      <div className="flex-1 flex flex-col gap-3 p-4">
        <div className="flex justify-end">
          <ModeToggle current="free" />
        </div>

        <div ref={canvasRef} className="w-full rounded border border-light-outline-variant bg-light-surface-container-low overflow-hidden scroll-mt-20 md:scroll-mt-4">
          <ConstructorCanvas
            scene={scene}
            label={t("builder.canvas.label")}
            selection={ordering ? null : selection}
            badges={ordering ? badgesOf(result) : undefined}
            focus={activeIds}
            highlight={ordering ? highlightOf(result) : []}
            poses={ordering && timeline && (player.playing || player.t > 0) ? posesAt(timeline, player.t) : undefined}
            onSelectParticipant={(id) => select({ kind: "participant", id })}
            onSelectApproach={(side) => select({ kind: "approach", side })}
            onAdd={ordering ? undefined : (side) => {
              dispatch({ type: "add", kind: "car", side });
              open("props");
            }}
          />
        </div>

        <div role="tablist" aria-label={t("builder.mobile.tabs")} className="grid grid-cols-3 gap-1 rounded border border-light-outline-variant bg-light-surface-container-low p-1">
          {TABS.map((k) => (
            <button
              key={k}
              type="button"
              role="tab"
              id={`builder-tab-${k}`}
              aria-selected={tab === k}
              aria-controls={`builder-panel-${k}`}
              onClick={() => open(k)}
              className={`py-1.5 rounded border font-label text-label-sm ${
                tab === k ? "bg-warning-container border-warning text-on-warning-container" : "border-transparent text-light-on-surface-variant"
              }`}
            >
              {t(`builder.mobile.${k}`)}
            </button>
          ))}
        </div>

        <div role="tabpanel" id={`builder-panel-${tab}`} aria-labelledby={`builder-tab-${tab}`} className="flex flex-col gap-3">
          {tab === "add" && <Palette scene={scene} selection={selection} dispatch={dispatch} onDragTool={() => {}} />}
          {tab === "props" && <PropertiesPanel scene={scene} selection={selection} dispatch={dispatch} />}
          {tab === "order" &&
            (result.ok ? (
              <>
                {timeline && timeline.steps.length > 0 && <PlayerControls tl={timeline} player={player} />}
                <OrderPanel rows={rows} count={participantCount(result)} active={player.active} onActivate={player.goTo} />
              </>
            ) : (
              <MessagePanel result={result} onEdit={() => open("add")} />
            ))}
        </div>
      </div>

      {/* Sticky above the app's bottom tab bar on phones (md and up: no tab bar). */}
      <footer className="sticky bottom-[60px] md:bottom-0 z-10 p-4 border-t border-light-outline-variant bg-light-surface-container-lowest">
        <button
          type="button"
          onClick={() => {
            open("order");
            // Bring the canvas to the top: the animation plays there, the player controls follow right under it.
            requestAnimationFrame(() => canvasRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
          }}
          className="w-full py-3 px-4 rounded bg-warning text-on-warning font-label text-label-lg flex items-center justify-center gap-2"
        >
          <Icon name="play_circle" size={20} />
          <span>{t("builder.mobile.solve")}</span>
        </button>
      </footer>
    </main>
  );
}
