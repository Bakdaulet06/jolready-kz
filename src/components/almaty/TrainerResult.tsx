import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { animate, motion, useReducedMotion } from "framer-motion";
import type { AlmatyAnswer, AlmatyScenario, OutcomeAnimation } from "../../types.ts";
import { useT } from "../../i18n/useT.ts";
import { reference } from "../../data/index.ts";
import { formatSeconds } from "../../logic/trainer.ts";
import SceneRenderer from "../scene/SceneRenderer.tsx";
import { planOutcome, posesAt } from "../scene/motion.ts";
import Icon from "../ui/Icon.tsx";
import { useFineText } from "../ui/FineText.tsx";
import { usePlaceName } from "./usePlaceName.ts";

type Props = {
  scenario: AlmatyScenario;
  answer: AlmatyAnswer;
  /** Label of the main button; undefined = this was the last situation (only «К итогу»). */
  nextLabel?: string;
  onNext: () => void;
  onSummary: () => void;
};

type Verdict = "ok" | "err" | "time";

const BANNER: Record<Verdict, { box: string; icon: string; iconBox: string; text: string; chip: string }> = {
  ok: {
    box: "border-success bg-success-container",
    icon: "check_circle",
    iconBox: "bg-success text-on-success",
    text: "text-on-success-container",
    chip: "border-success text-on-success-container",
  },
  err: {
    box: "border-light-error bg-light-error-container",
    icon: "cancel",
    iconBox: "bg-light-error text-light-on-error",
    text: "text-light-on-error-container",
    chip: "border-light-error text-light-on-error-container",
  },
  time: {
    box: "border-warning bg-warning-container",
    icon: "timer_off",
    iconBox: "bg-warning text-on-warning",
    text: "text-on-warning-container",
    chip: "border-warning text-on-warning-container",
  },
};

/**
 * Result of one situation (design tpl-almaty-result). The scene plays the outcome of the chosen action
 * (on a timeout: the right action, as the "разбор"); the explanation, rule, fine and consequence follow.
 */
export default function TrainerResult({ scenario, answer, nextLabel, onNext, onSummary }: Props) {
  const { t, pick } = useT();
  const fineText = useFineText();
  const place = usePlaceName(scenario);
  const reduceMotion = useReducedMotion();
  const verdict: Verdict = answer.timedOut ? "time" : answer.correct ? "ok" : "err";
  const style = BANNER[verdict];

  const shown = answer.action ?? scenario.correct;
  const outcome = scenario.outcomes[shown];
  // No animation given: the right action drives through safely; a wrong one just gets the red flash.
  const animation: OutcomeAnimation | undefined = outcome?.animation ?? (shown === scenario.correct ? "safe" : undefined);
  const plan = useMemo(() => (animation ? planOutcome(scenario, shown, animation) : undefined), [scenario, shown, animation]);

  const instant = !!reduceMotion || !plan || plan.end === 0;
  const [clock, setClock] = useState({ t: instant ? (plan?.end ?? 0) : 0, done: instant });
  useEffect(() => {
    if (!plan || instant) return;
    const controls = animate(0, plan.end, {
      duration: plan.end,
      ease: "linear",
      onUpdate: (v) => setClock({ t: v, done: false }),
      onComplete: () => setClock({ t: plan.end, done: true }),
    });
    return () => controls.stop();
  }, [plan, instant]);

  const good = verdict === "ok";
  const shake = clock.done && !!plan?.hit && animation === "collision" && !reduceMotion;
  const rule = reference.rules.find((r) => r.id === scenario.ruleId);
  const fine = fineText(scenario.fineId);
  const fineArticle = reference.fines.find((f) => f.id === scenario.fineId)?.article;
  const sub = answer.timedOut ? t("almaty.result.timeoutText") : pick(outcome?.text);

  return (
    <div className="flex flex-col gap-3 md:gap-5">
      <header className={`rounded border p-3 md:p-4 flex flex-wrap items-center gap-4 ${style.box}`} role="status">
        <div className="flex items-center gap-3">
          <span className={`w-9 h-9 md:w-11 md:h-11 rounded flex items-center justify-center shrink-0 ${style.iconBox}`}>
            <Icon name={style.icon} size={22} />
          </span>
          <div className="flex flex-col">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className={`font-headline text-title-lg md:text-headline-md ${style.text}`}>
                {t(`almaty.result.${verdict === "ok" ? "ok" : verdict === "err" ? "wrong" : "timeout"}`)}
              </h1>
              <span className={`px-2 py-0.5 rounded bg-light-surface-container-lowest border font-mono text-label-sm tabular-nums ${style.chip}`}>
                {t("almaty.result.reaction", { s: formatSeconds(answer.reactionMs) })}
              </span>
            </div>
            {sub && <p className={`font-body text-body-md ${style.text}`}>{sub}</p>}
          </div>
        </div>
      </header>

      <div className="grid grid-cols-12 gap-5 items-start">
        <section className="col-span-12 lg:col-span-6 rounded border border-light-outline-variant bg-light-surface-container-lowest p-3 md:p-4 flex flex-col gap-3 max-md:[&>div:last-child]:max-w-[min(100%,40svh)] max-md:[&>div:last-child]:mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-headline text-title-md text-light-on-surface">{t("almaty.result.scheme")}</h2>
            {place && <span className="font-mono text-label-sm text-light-on-surface-variant">{place}</span>}
          </div>
          <motion.div
            className="w-full rounded border border-light-outline-variant bg-light-surface-container-low overflow-hidden"
            animate={shake ? { x: [0, -8, 8, -6, 6, -3, 0] } : { x: 0 }}
            transition={{ duration: 0.45 }}
          >
            <SceneRenderer
              scene={scenario.scene}
              label={pick(scenario.prompt)}
              // Frozen where they met; a clean run goes back to the starting picture.
              poses={plan && (!clock.done || plan.hit) ? posesAt(plan, clock.t) : undefined}
              flash={clock.done && !reduceMotion ? (good ? "ok" : "bad") : undefined}
            />
          </motion.div>
        </section>

        {clock.done && (
          <section className="col-span-12 lg:col-span-6 flex flex-col gap-3">
            <div className="rounded border border-light-outline-variant bg-light-surface-container-lowest p-3.5 flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">{t("almaty.result.correctAction")}</span>
              <p className="font-label text-label-md text-light-on-surface">
                {t("almaty.result.rightAction", { action: t(`almaty.action.${scenario.correct}`) })}
              </p>
              <p className="font-body text-body-md text-light-on-surface">{pick(scenario.explanation)}</p>
            </div>

            <div className={`grid gap-3 ${fine ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"}`}>
              {rule && (
                <div className="rounded border border-light-outline-variant bg-light-surface-container-lowest p-3.5 flex flex-col gap-1.5">
                  <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">{t("almaty.result.rule")}</span>
                  <Link to={`/ref/rules/${rule.id}`} className="inline-flex items-center gap-1 font-mono text-label-md text-light-on-surface hover:underline">
                    <span>{t("ref.rulePoint", { n: rule.number })}</span>
                    <Icon name="open_in_new" size={14} />
                  </Link>
                  <span className="font-body text-body-sm text-light-on-surface-variant">{pick(rule.title)}</span>
                </div>
              )}
              {fine && (
                <div className="rounded border border-light-outline-variant bg-light-surface-container-lowest p-3.5 flex flex-col gap-1.5">
                  <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">{t("almaty.result.fine")}</span>
                  <Link to={`/ref/fines/${scenario.fineId}`} className="font-mono text-title-md text-light-on-surface tabular-nums hover:underline">
                    {fine}
                  </Link>
                  {fineArticle && <span className="font-body text-body-sm text-light-on-surface-variant">{fineArticle}</span>}
                </div>
              )}
            </div>

            <div className="rounded border border-light-outline-variant bg-light-surface-container-low p-3.5 flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">{t("almaty.result.consequence")}</span>
              <p className="font-body text-body-sm text-light-on-surface">{pick(scenario.consequence)}</p>
            </div>

            {/* Phone: the way on stays pinned above the tab bar (design tpl-almaty-mobile, «Дальше» at the bottom). */}
            <div className="grid grid-cols-3 gap-2.5 max-md:sticky max-md:bottom-[calc(55px+max(6px,env(safe-area-inset-bottom)))] max-md:z-10 max-md:-mx-4 max-md:px-4 max-md:py-2 max-md:bg-light-surface-container-lowest max-md:border-t max-md:border-light-outline-variant">
              {nextLabel ? (
                <>
                  <button
                    type="button"
                    onClick={onSummary}
                    className="py-3 px-3 rounded border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low font-label text-label-md text-light-on-surface flex items-center justify-center gap-1.5 transition-colors duration-state-change"
                  >
                    {t("almaty.result.toSummary")}
                  </button>
                  <button
                    type="button"
                    onClick={onNext}
                    className="col-span-2 py-3 px-3 md:px-4 rounded bg-warning hover:opacity-95 text-on-warning font-label text-label-md md:text-label-lg flex items-center justify-center gap-2 transition-opacity duration-state-change"
                  >
                    <span>{nextLabel}</span>
                    <Icon name="arrow_forward" />
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={onSummary}
                  className="col-span-3 py-3 px-4 rounded bg-warning hover:opacity-95 text-on-warning font-label text-label-lg flex items-center justify-center gap-2 transition-opacity duration-state-change"
                >
                  <span>{t("almaty.result.toSummary")}</span>
                  <Icon name="arrow_forward" />
                </button>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
