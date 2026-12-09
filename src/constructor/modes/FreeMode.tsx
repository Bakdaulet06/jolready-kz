// «Свободный» mode (design tpl-builder): palette | toolbar + canvas | properties. Below lg: MobileFreeMode (tabs).
// «Решить ситуацию» opens /builder/solve; the mode switch opens «Проверь себя»; «Поделиться» opens the link dialog.
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Icon from "../../components/ui/Icon.tsx";
import { useT } from "../../i18n/useT.ts";
import ConstructorCanvas from "../render/ConstructorCanvas.tsx";
import Palette from "../editor/Palette.tsx";
import PropertiesPanel from "../editor/PropertiesPanel.tsx";
import { saveSessionScene, useEditor } from "../editor/useEditor.ts";
import { DRAG_MIME, decodeTool, toolAction, type Tool } from "../editor/tools.ts";
import ModeToggle from "./ModeToggle.tsx";
import MobileFreeMode from "./MobileFreeMode.tsx";
import ShareDialog from "./ShareDialog.tsx";
import { DESKTOP_QUERY, useMediaQuery } from "./useMediaQuery.ts";

const TOOL = "px-2 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low font-label text-label-sm flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-light-surface-container-lowest";

export default function FreeMode() {
  const { t } = useT();
  const navigate = useNavigate();
  const [state, dispatch] = useEditor();
  const [sharing, setSharing] = useState(false);
  const [dragging, setDragging] = useState<Tool | null>(null);
  const { scene, selection } = state;
  const desktop = useMediaQuery(DESKTOP_QUERY);
  const share = sharing && <ShareDialog scene={scene} onClose={() => setSharing(false)} />;

  if (!desktop) {
    return (
      <>
        <MobileFreeMode state={state} dispatch={dispatch} onShare={() => setSharing(true)} />
        {share}
      </>
    );
  }

  return (
    <main className="flex-1 min-w-0 px-4 md:px-6 py-5 flex flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-light-outline-variant">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h1 className="font-headline text-headline-md text-light-on-surface">{t("pages.builder")}</h1>
          <span className="font-body text-body-sm text-light-on-surface-variant">{t("builder.subtitle")}</span>
        </div>
        <span className="px-2.5 py-1 rounded border border-light-outline-variant bg-light-surface-container-low font-mono text-label-sm text-light-on-surface-variant tabular-nums">
          {t("builder.status", { n: scene.participants.length })}
        </span>
      </header>

      <div className="flex flex-col lg:flex-row items-start gap-4">
        <Palette scene={scene} selection={selection} dispatch={dispatch} onDragTool={setDragging} />

        <section className="flex-1 min-w-0 w-full flex flex-col gap-3" aria-label={t("builder.canvas.label")}>
          <div className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1 min-w-0">
              <button type="button" className={`${TOOL} text-light-on-surface`} disabled={state.past.length === 0} onClick={() => dispatch({ type: "undo" })}>
                <Icon name="undo" size={16} />
                <span>{t("builder.toolbar.undo")}</span>
              </button>
              <button type="button" className={`${TOOL} text-light-on-surface`} disabled={state.future.length === 0} onClick={() => dispatch({ type: "redo" })}>
                <Icon name="redo" size={16} />
                <span>{t("builder.toolbar.redo")}</span>
              </button>
              <button type="button" className={`${TOOL} text-light-on-surface-variant`} onClick={() => dispatch({ type: "clear" })}>
                <Icon name="delete_sweep" size={16} />
                <span>{t("builder.toolbar.clear")}</span>
              </button>
              <button type="button" className={`${TOOL} text-light-on-surface-variant`} onClick={() => setSharing(true)}>
                <Icon name="share" size={16} />
                <span>{t("builder.share.button")}</span>
              </button>
            </div>
            <ModeToggle current="free" />
          </div>

          <div className="rounded border border-light-outline-variant bg-light-surface-container-lowest p-3 flex flex-col gap-3">
            <div className="w-full rounded border border-light-outline-variant bg-light-surface-container-low overflow-hidden">
              <ConstructorCanvas
                scene={scene}
                label={t("builder.canvas.label")}
                selection={selection}
                onSelectParticipant={(id) => dispatch({ type: "select", selection: { kind: "participant", id } })}
                onSelectApproach={(side) => dispatch({ type: "select", selection: { kind: "approach", side } })}
                onAdd={(side) => dispatch({ type: "add", kind: "car", side })}
                dropActive={dragging !== null}
                onDropData={(side, data) => {
                  const tool = decodeTool(data.getData(DRAG_MIME));
                  setDragging(null);
                  if (tool) dispatch(toolAction(scene, side, tool));
                }}
              />
            </div>
            <button
              type="button"
              onClick={() => {
                saveSessionScene(scene);
                navigate("/builder/solve");
              }}
              className="w-full py-3 px-4 rounded bg-warning hover:opacity-95 text-on-warning font-label text-label-lg flex items-center justify-center gap-2 transition-opacity duration-state-change"
            >
              <Icon name="play_circle" size={20} />
              <span>{t("builder.toolbar.solve")}</span>
            </button>
          </div>
        </section>

        <PropertiesPanel scene={scene} selection={selection} dispatch={dispatch} />
      </div>

      {share}
    </main>
  );
}
