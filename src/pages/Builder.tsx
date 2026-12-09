import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useT } from "../i18n/useT.ts";
import ConstructorCanvas, { type CanvasSelection } from "../constructor/render/ConstructorCanvas.tsx";
import { PRESETS } from "../constructor/model/presets.ts";
import { decodeScene } from "../constructor/model/encode.ts";

/**
 * Конструктор (design tpl-builder). For now: the canvas with the presets list and selection.
 * The editor (palette, properties, undo/redo, «Решить») is the next build-order item.
 */
export default function Builder() {
  const { t, pick } = useT();
  const [params] = useSearchParams();
  const [presetId, setPresetId] = useState(() => params.get("preset") ?? "mainTurn");
  const [selection, setSelection] = useState<CanvasSelection>(null);
  // A shared link (?s=…) opens its scene; otherwise a preset (?preset=… or the default).
  const [shared] = useState(() => {
    const s = params.get("s");
    return s ? decodeScene(s) : null;
  });
  const [useShared, setUseShared] = useState(shared !== null);
  const preset = PRESETS.find((p) => p.id === presetId) ?? PRESETS[0];
  const scene = useShared && shared ? shared : preset.scene;

  return (
    <main className="flex-1 min-w-0 px-4 md:px-6 py-5 flex flex-col gap-4">
      <header className="flex flex-wrap items-baseline gap-x-3 gap-y-1 pb-3 border-b border-light-outline-variant">
        <h1 className="font-headline text-headline-md text-light-on-surface">{t("pages.builder")}</h1>
        <span className="font-body text-body-sm text-light-on-surface-variant">{t("builder.subtitle")}</span>
      </header>

      <div className="flex flex-col md:flex-row items-start gap-4">
        <aside className="w-full md:w-[232px] shrink-0 rounded border border-light-outline-variant bg-light-surface-container-lowest p-3 flex flex-col gap-1.5">
          <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">{t("builder.presets")}</span>
          {PRESETS.map((p) => {
            const active = !useShared && p.id === preset.id;
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setPresetId(p.id);
                  setUseShared(false);
                  setSelection(null);
                }}
                className={`w-full text-left px-2.5 py-2 rounded border font-label text-label-sm flex items-center justify-between gap-1.5 transition-colors duration-state-change ${
                  active
                    ? "border-warning bg-warning-container text-on-warning-container"
                    : "border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low text-light-on-surface"
                }`}
              >
                <span>{pick(p.title)}</span>
                {p.real && (
                  <span className="px-1.5 py-0.5 rounded bg-light-surface-container font-mono text-[10px] text-light-on-surface-variant shrink-0">
                    {t("builder.almaty")}
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        <section className="flex-1 min-w-0 w-full rounded border border-light-outline-variant bg-light-surface-container-lowest p-3">
          <div className="w-full rounded border border-light-outline-variant bg-light-surface-container-low overflow-hidden">
            <ConstructorCanvas
              scene={scene}
              label={t("builder.canvas.label")}
              selection={selection}
              onSelectParticipant={(id) => setSelection({ kind: "participant", id })}
              onSelectApproach={(side) => setSelection({ kind: "approach", side })}
              onAdd={() => {}}
            />
          </div>
        </section>
      </div>
    </main>
  );
}
