// Result view (design tpl-builder-solve + tpl-builder-cases): the solved order with reasons and citations,
// or a calm message when the scene can't be solved. The scene comes from the editor's session (or ?s= / ?preset=).
// The player (play / pause / next step) and live re-solve are the next build-order item.
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Icon from "../../components/ui/Icon.tsx";
import { useT } from "../../i18n/useT.ts";
import { initialScene, saveSessionScene } from "../editor/useEditor.ts";
import ConstructorCanvas from "../render/ConstructorCanvas.tsx";
import MessagePanel from "../result/MessagePanel.tsx";
import OrderPanel from "../result/OrderPanel.tsx";
import { badgesOf, highlightOf, junctionSummary, participantCount, resultRows } from "../result/rows.ts";
import { solve } from "../solver/index.ts";

export default function SolveMode() {
  const { t } = useT();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const scene = useMemo(() => initialScene(params), [params]);
  const result = useMemo(() => solve(scene), [scene]);
  const rows = useMemo(() => resultRows(scene, result), [scene, result]);
  const [active, setActive] = useState(0);

  // «Изменить ситуацию» must open this same scene, also when it came from a link.
  useEffect(() => saveSessionScene(scene), [scene]);

  const edit = () => navigate("/builder");
  const summary = junctionSummary(scene);
  const summaryText =
    summary.kind === "lights"
      ? t("builder.solve.lights")
      : summary.kind === "main"
        ? `${t("builder.solve.unregulated")} · ${t("builder.solve.mainRoad", { sides: summary.main.map((s) => t(`builder.sideShort.${s}`)).join("–") })}`
        : t("builder.solve.equal");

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
          {result.ok && (
            <div className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 flex flex-wrap items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-warning-container border border-warning font-mono text-label-sm text-on-warning-container">{t("builder.solve.solved")}</span>
              <span className="font-body text-body-sm text-light-on-surface-variant">{summaryText}</span>
            </div>
          )}
          <div className="rounded border border-light-outline-variant bg-light-surface-container-lowest p-3">
            <div className="w-full rounded border border-light-outline-variant bg-light-surface-container-low overflow-hidden">
              <ConstructorCanvas
                scene={scene}
                label={t("builder.canvas.label")}
                badges={badgesOf(result)}
                focus={result.ok ? (rows[active]?.participants.map((p) => p.id) ?? []) : undefined}
                highlight={highlightOf(result)}
              />
            </div>
          </div>
        </section>

        {result.ok ? (
          <OrderPanel rows={rows} count={participantCount(result)} active={active} onActivate={setActive} />
        ) : (
          <MessagePanel result={result} onEdit={edit} />
        )}
      </div>
    </main>
  );
}
