import { useEffect, useRef, useState } from "react";
import type { Action, AlmatyScenario } from "../../types.ts";
import { useT } from "../../i18n/useT.ts";
import { formatClock, formatSeconds, timerPhase } from "../../logic/trainer.ts";
import SceneRenderer from "../scene/SceneRenderer.tsx";
import Icon from "../ui/Icon.tsx";
import SampleBadge from "../ui/SampleBadge.tsx";
import ActionButton from "./ActionButton.tsx";
import { usePlaceName } from "./usePlaceName.ts";

/** One row of buttons on wide screens, however many actions the situation offers (2–4). */
const WIDE_COLS: Record<number, string> = { 2: "lg:grid-cols-2", 3: "lg:grid-cols-3", 4: "lg:grid-cols-4" };

type Props = {
  scenario: AlmatyScenario;
  /** 1-based place in the session, and the session size. */
  n: number;
  total: number;
  timer: boolean;
  /** Small label before the counter (tests: «Базовый тест» / «Итоговый тест»). */
  kicker?: string;
  /** `action: null` = the time ran out. `reactionMs` = from the scene being shown. */
  onDecide: (action: Action | null, reactionMs: number) => void;
};

/**
 * One timed situation (design tpl-almaty-situation). Mount with a fresh key per situation:
 * the clock starts when it mounts, i.e. when the scene is shown.
 */
export default function TrainerSituation({ scenario, n, total, timer, kicker, onDecide }: Props) {
  const { t, pick } = useT();
  const place = usePlaceName(scenario);
  const limitMs = scenario.timerSec * 1000;
  /** performance.now() when the scene appeared (set on mount). */
  const shownAt = useRef(0);
  const decided = useRef(false);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    shownAt.current = performance.now();
  }, []);

  /** `at` = the click's event timestamp (same clock as performance.now()). */
  const decide = (action: Action, at: number) => {
    if (decided.current) return;
    decided.current = true;
    onDecide(action, at - shownAt.current);
  };

  useEffect(() => {
    if (!timer) return;
    const id = window.setInterval(() => {
      const ms = performance.now() - shownAt.current;
      setElapsed(ms);
      if (ms >= limitMs && !decided.current) {
        decided.current = true;
        onDecide(null, limitMs);
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [timer, limitMs, onDecide]);

  const remaining = Math.max(0, limitMs - elapsed);
  const phase = timerPhase(remaining);
  const alert = phase !== "normal";
  const timerText =
    phase === "normal" ? t("almaty.run.timerLeft", { s: formatSeconds(remaining) }) : phase === "urgent" ? t("almaty.run.timerUrgent") : t("almaty.run.timerOut");

  return (
    <div className="flex flex-col gap-3 md:gap-4">
      <header className="flex flex-wrap items-center gap-2 md:gap-2.5 pb-2 md:pb-3 border-b border-light-outline-variant">
        {kicker && <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">{kicker}</span>}
        <span className="px-2.5 py-1 rounded bg-warning-container border border-warning font-mono text-label-sm text-on-warning-container tabular-nums">
          {t("almaty.run.counter", { n, total })}
        </span>
        <span className="px-2.5 py-1 rounded border border-light-outline-variant bg-light-surface-container-low font-label text-label-sm text-light-on-surface">
          {t(`almaty.category.${scenario.category}`)}
        </span>
        {place && (
          <span className="flex items-center gap-1 font-label text-label-sm text-light-on-surface-variant">
            <Icon name="location_on" size={16} className="text-light-primary" />
            <span>{place}</span>
          </span>
        )}
      </header>

      {timer && (
        <section
          className="rounded border border-light-outline-variant bg-light-surface-container-lowest p-2.5 md:p-3 flex flex-col gap-1.5 md:gap-2"
          aria-label={t("almaty.run.timerAria")}
        >
          <div className="flex items-center justify-between gap-3">
            <span className="font-label text-label-md text-light-on-surface flex items-center gap-1.5" aria-live={alert ? "assertive" : "off"}>
              <Icon name="timer" size={18} className={alert ? "text-light-error" : "text-warning"} />
              {/* Phone: the clock alone while time is normal (design tpl-almaty-mobile); warnings always show. */}
              <span className={alert ? "" : "max-md:sr-only"}>{timerText}</span>
            </span>
            <span className={`font-mono text-title-md tabular-nums ${alert ? "text-light-error" : "text-light-on-surface"}`}>
              {t("almaty.run.clock", { s: formatClock(remaining) })}
            </span>
          </div>
          <div className="w-full h-2.5 md:h-3 rounded-full bg-light-surface-container-high overflow-hidden">
            <div
              className={`h-full rounded-full ${alert ? "bg-light-error" : "bg-warning"}`}
              style={{ width: `${(remaining / limitMs) * 100}%` }}
            />
          </div>
        </section>
      )}

      <section className="rounded border border-light-outline-variant bg-light-surface-container-lowest p-3 md:p-4 flex flex-col gap-2 md:gap-3">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <h1 className="font-headline text-title-md md:text-title-lg text-light-on-surface">
            {pick(scenario.prompt)}
            <SampleBadge sample={scenario.sample} />
          </h1>
          {scenario.context && <span className="font-body text-body-sm text-light-on-surface-variant">{pick(scenario.context)}</span>}
        </div>
        <div className="w-full rounded border border-light-outline-variant bg-light-surface-container-low overflow-hidden">
          {/* Phone: the square scene is capped by screen height so the action buttons stay in view. */}
          <div className="max-w-[460px] max-md:max-w-[min(100%,34svh)] mx-auto">
            <SceneRenderer scene={scenario.scene} label={pick(scenario.prompt)} />
          </div>
        </div>
      </section>

      <section aria-label={t("almaty.run.actionsLabel")} className={`grid grid-cols-2 gap-2.5 md:gap-3 ${WIDE_COLS[scenario.actions.length] ?? "lg:grid-cols-4"}`}>
        {scenario.actions.map((action) => (
          <ActionButton
            key={action}
            action={action}
            title={t(`almaty.action.${action}`)}
            hint={pick(scenario.actionHints?.[action])}
            onClick={(e) => decide(action, e.timeStamp)}
          />
        ))}
      </section>
    </div>
  );
}
