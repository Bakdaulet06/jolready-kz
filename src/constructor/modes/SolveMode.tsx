// Result view (design tpl-builder-solve + tpl-builder-live + tpl-builder-cases): the solved order with reasons and
// citations and the player, or a calm message when the scene can't be solved.
// Live re-solve: tapping a car or an approach opens the same properties panel as the editor; every change re-runs
// the solver at once, «Порядок изменился» shows and the rows that moved are marked «было: Шаг N».
// The scene is the editor's (session), or comes from ?s= / ?preset=.
import { useMemo, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import Icon from "../../components/ui/Icon.tsx";
import { useT } from "../../i18n/useT.ts";
import PropertiesPanel from "../editor/PropertiesPanel.tsx";
import { useEditor } from "../editor/useEditor.ts";
import type { ConstructorScene } from "../model/scene.ts";
import PlayerControls from "../player/PlayerControls.tsx";
import { buildTimeline, posesAt } from "../player/timeline.ts";
import { usePlayer } from "../player/usePlayer.ts";
import ConstructorCanvas from "../render/ConstructorCanvas.tsx";
import MessagePanel from "../result/MessagePanel.tsx";
import ModeToggle from "./ModeToggle.tsx";
import OrderPanel from "../result/OrderPanel.tsx";
import { badgesOf, highlightOf, junctionSummary, orderChanges, participantCount, resultRows, type OrderChanges } from "../result/rows.ts";
import { solve, type SolveResult } from "../solver/index.ts";

export default function SolveMode() {
  const { t } = useT();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [state, dispatch] = useEditor(params);
  const { scene, selection } = state;

  const result = useMemo(() => solve(scene), [scene]);
  const rows = useMemo(() => resultRows(scene, result), [scene, result]);
  const timeline = useMemo(() => (result.ok ? buildTimeline(scene, result.steps.map((s) => s.participants)) : null), [scene, result]);
  // «Показать анимацию» from the quiz opens this view already playing.
  const location = useLocation();
  const autoplay = (location.state as { autoplay?: boolean } | null)?.autoplay === true;
  const player = usePlayer(timeline, { autoplay });

  // What the last edit changed in the order (render-time update when the scene changes).
  const [last, setLast] = useState<{ scene: ConstructorScene; result: SolveResult; changes: OrderChanges }>({ scene, result, changes: {} });
  if (last.scene !== scene) setLast({ scene, result, changes: orderChanges(last.result, result) });
  const changed = Object.keys(last.changes).length > 0;

  // Opening the editor keeps the scene: useEditor stores it in the session on every change.
  const edit = () => navigate("/builder");
  const summary = junctionSummary(scene);
  const summaryText =
    summary.kind === "lights"
      ? t("builder.solve.lights")
      : summary.kind === "main"
        ? `${t("builder.solve.unregulated")} · ${t("builder.solve.mainRoad", { sides: summary.main.map((s) => t(`builder.sideShort.${s}`)).join("–") })}`
        : t("builder.solve.equal");

  const activeRow = rows[player.active];
  const showPoses = timeline && (player.playing || player.t > 0);

  return (
    <main className="flex-1 min-w-0 px-4 md:px-6 py-5 flex flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-light-outline-variant">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h1 className="font-headline text-headline-md text-light-on-surface">{t("builder.solve.title")}</h1>
          <span className="font-body text-body-sm text-light-on-surface-variant">{t("builder.solve.subtitle")}</span>
        </div>
        <button
          type="button"
          onClick={edit}
          className="px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low font-label text-label-sm text-light-on-surface flex items-center gap-1.5 transition-colors duration-state-change"
        >
          <Icon name="edit" size={16} />
          <span>{t("builder.solve.edit")}</span>
        </button>
      </header>

      <div className="flex flex-col lg:flex-row items-start gap-5">
        <section className="flex-1 min-w-0 w-full flex flex-col gap-3" aria-label={t("builder.canvas.label")}>
          <div className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {result.ok && (
                <span className="px-2 py-0.5 rounded bg-warning-container border border-warning font-mono text-label-sm text-on-warning-container">{t("builder.solve.solved")}</span>
              )}
              <span className="font-body text-body-sm text-light-on-surface-variant">{summaryText}</span>
            </div>
            <ModeToggle current="free" />
          </div>

          <div className="rounded border border-light-outline-variant bg-light-surface-container-lowest p-3 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2" aria-live="polite">
              <span className="font-body text-body-sm text-light-on-surface-variant">{t("builder.solve.editHint")}</span>
              {changed && (
                <span className="px-2.5 py-0.5 rounded bg-warning-container border border-warning font-label text-label-sm text-on-warning-container flex items-center gap-1">
                  <Icon name="autorenew" size={14} />
                  <span>{t("builder.solve.changed")}</span>
                </span>
              )}
            </div>
            <div className="w-full rounded border border-light-outline-variant bg-light-surface-container-low overflow-hidden">
              <ConstructorCanvas
                scene={scene}
                label={t("builder.canvas.label")}
                selection={selection}
                badges={badgesOf(result)}
                focus={result.ok ? (activeRow?.participants.map((p) => p.id) ?? []) : undefined}
                highlight={highlightOf(result)}
                poses={showPoses ? posesAt(timeline, player.t) : undefined}
                onSelectParticipant={(id) => {
                  player.pause();
                  dispatch({ type: "select", selection: { kind: "participant", id } });
                }}
                onSelectApproach={(side) => {
                  player.pause();
                  dispatch({ type: "select", selection: { kind: "approach", side } });
                }}
              />
            </div>
            {timeline && timeline.steps.length > 0 && <PlayerControls tl={timeline} player={player} />}
          </div>
        </section>

        <div className="w-full lg:w-[340px] shrink-0 flex flex-col gap-4">
          {selection && <PropertiesPanel scene={scene} selection={selection} dispatch={dispatch} width="lg:w-full" />}
          {result.ok ? (
            <OrderPanel
              rows={rows}
              count={participantCount(result)}
              active={player.active}
              changes={last.changes}
              onActivate={(i) => {
                dispatch({ type: "select", selection: null });
                player.goTo(i);
              }}
            />
          ) : (
            <MessagePanel result={result} onEdit={edit} />
          )}
        </div>
      </div>
    </main>
  );
}
