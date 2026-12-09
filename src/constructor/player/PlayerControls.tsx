// Player controls under the canvas (design tpl-builder-solve): Играть · Пауза · Следующий шаг · Заново,
// «Шаг k из N» and one progress bar per step.
import Icon from "../../components/ui/Icon.tsx";
import { useT } from "../../i18n/useT.ts";
import { stepProgress, type Timeline } from "./timeline.ts";
import type { Player } from "./usePlayer.ts";

const SECONDARY =
  "px-2.5 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container font-label text-label-sm flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-light-surface-container-lowest";

export default function PlayerControls({ tl, player }: { tl: Timeline; player: Player }) {
  const { t } = useT();
  const total = tl.steps.length;
  const shown = Math.min(Math.max(player.active, 0), total - 1) + 1;
  return (
    <div className="rounded border border-light-outline-variant bg-light-surface-container-low p-3 flex flex-col gap-2.5" role="group" aria-label={t("builder.player.label")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={player.play} className="px-3 py-1.5 rounded bg-warning text-on-warning font-label text-label-sm flex items-center gap-1">
            <Icon name="play_arrow" size={16} />
            <span>{t("builder.player.play")}</span>
          </button>
          <button type="button" onClick={player.pause} disabled={!player.playing} className={`${SECONDARY} text-light-on-surface`}>
            <Icon name="pause" size={16} />
            <span>{t("builder.player.pause")}</span>
          </button>
          <button type="button" onClick={player.next} className={`${SECONDARY} text-light-on-surface`}>
            <Icon name="skip_next" size={16} />
            <span>{t("builder.player.next")}</span>
          </button>
          <button type="button" onClick={player.replay} className={`${SECONDARY} text-light-on-surface-variant`}>
            <Icon name="replay" size={16} />
            <span>{t("builder.player.replay")}</span>
          </button>
        </div>
        <span className="font-mono text-label-sm text-light-on-surface tabular-nums" aria-live="polite">
          {t("builder.player.stepOf", { n: shown, total })}
        </span>
      </div>
      <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}>
        {tl.steps.map((_, i) => (
          <div key={i} className="h-2 rounded-full bg-light-surface-container-high overflow-hidden">
            <div className="h-full rounded-full bg-warning" style={{ width: `${stepProgress(tl, player.t, i) * 100}%` }} />
          </div>
        ))}
      </div>
    </div>
  );
}
