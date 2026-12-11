import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import type { TrainerSet } from "../types.ts";
import { useProgress } from "../ProgressContext.ts";
import { useT } from "../i18n/useT.ts";
import { almaty } from "../data/index.ts";
import {
  ALMATY_CATEGORIES,
  SESSION_SIZES,
  buildSession,
  newSessionId,
  setScenarios,
  trainableHotspots,
  trainingPool,
} from "../logic/trainer.ts";
import Icon from "../components/ui/Icon.tsx";

const PICKED = "border-warning bg-warning-container text-on-warning-container";
const IDLE = "border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low text-light-on-surface";

const sameSet = (a: TrainerSet, b: TrainerSet) => JSON.stringify(a) === JSON.stringify(b);

/** Trainer start (design tpl-almaty-trainer): set, size, timer → «Начать тренировку». */
export default function AlmatyTrainer() {
  const { t, plural, pick } = useT();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { attempts, almaty: progress, startSession } = useProgress();

  const pool = trainingPool(almaty.scenarios);
  const zones = trainableHotspots(almaty.hotspots, almaty.scenarios);
  // «Моя зона»: the hotspot picked on the map (?zone=), else the first one with training situations.
  const fromMap = zones.find((h) => h.id === params.get("zone"));
  const zone = fromMap ?? zones[0];

  // A category from the section home's weak areas (?category=).
  const fromHome = ALMATY_CATEGORIES.find((c) => c === params.get("category"));
  const [set, setSet] = useState<TrainerSet>(
    fromMap ? { kind: "zone", hotspotId: fromMap.id } : fromHome ? { kind: "category", category: fromHome } : { kind: "all" },
  );
  const [count, setCount] = useState<number>(SESSION_SIZES[SESSION_SIZES.length - 1]);
  const [timer, setTimer] = useState(true);

  const secs = pool.map((s) => s.timerSec);
  const timerSpan = secs.length ? (Math.min(...secs) === Math.max(...secs) ? `${secs[0]}` : `${Math.min(...secs)}–${Math.max(...secs)}`) : "";
  const zoneCount = zone ? pool.filter((s) => zone.scenarioIds.includes(s.id)).length : 0;
  const available = setScenarios({ scenarios: almaty.scenarios, hotspots: almaty.hotspots, set, attempts, sessions: progress.sessions, id: "count" }).length;

  const start = () => {
    const session = buildSession({
      scenarios: almaty.scenarios,
      hotspots: almaty.hotspots,
      set,
      count,
      timer,
      attempts,
      sessions: progress.sessions,
      id: newSessionId(),
    });
    if (!session.scenarioIds.length) return;
    startSession(session);
    navigate("/almaty/train/run");
  };

  const setCards: { set: TrainerSet; title: string; text: string }[] = [
    { set: { kind: "all" }, title: t("almaty.trainer.all"), text: plural("almaty.trainer.scenarios", pool.length) },
    ...(zone
      ? [
          {
            set: { kind: "zone", hotspotId: zone.id } as TrainerSet,
            title: t("almaty.trainer.zone", { name: pick(zone.name) }),
            text: fromMap ? t("almaty.trainer.zoneFromMap") : plural("almaty.trainer.scenarios", zoneCount),
          },
        ]
      : []),
    { set: { kind: "weak" }, title: t("almaty.trainer.weak"), text: t("almaty.trainer.weakText") },
  ];

  return (
    <div className="max-w-4xl w-full mx-auto px-4 md:px-8 py-7 flex flex-col gap-6">
      <header className="flex flex-col gap-1 pb-4 border-b border-light-outline-variant">
        <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">{t("almaty.trainer.kicker")}</span>
        <h1 className="font-headline text-headline-lg text-light-on-surface">{t("almaty.trainer.title")}</h1>
        <p className="font-body text-body-md text-light-on-surface-variant">{t("almaty.trainer.subtitle")}</p>
      </header>

      <section className="flex flex-col gap-3">
        <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">{t("almaty.trainer.setLabel")}</span>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {setCards.map((card) => {
            const picked = sameSet(card.set, set);
            return (
              <button
                key={card.set.kind}
                type="button"
                aria-pressed={picked}
                onClick={() => setSet(card.set)}
                className={`p-4 rounded border text-left flex flex-col gap-1 transition-colors duration-state-change ${picked ? PICKED : IDLE}`}
              >
                <span className="font-headline text-title-md">{card.title}</span>
                <span className={`font-body text-body-sm ${picked ? "" : "text-light-on-surface-variant"}`}>{card.text}</span>
              </button>
            );
          })}
        </div>

        <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider pt-2">{t("almaty.trainer.categoriesLabel")}</span>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
          {ALMATY_CATEGORIES.map((category) => {
            const option: TrainerSet = { kind: "category", category };
            const picked = sameSet(option, set);
            return (
              <button
                key={category}
                type="button"
                aria-pressed={picked}
                onClick={() => setSet(option)}
                className={`p-3 rounded border text-left font-label text-label-sm transition-colors duration-state-change ${picked ? PICKED : IDLE}`}
              >
                {t(`almaty.category.${category}`)}
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded border border-light-outline-variant bg-light-surface-container-lowest p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <span className="font-label text-label-sm text-light-on-surface-variant">{t("almaty.trainer.countLabel")}</span>
          <div className="grid grid-cols-2 gap-2">
            {SESSION_SIZES.map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={count === n}
                onClick={() => setCount(n)}
                className={`py-2 rounded border font-mono text-label-md transition-colors duration-state-change ${count === n ? PICKED : IDLE}`}
              >
                {plural("almaty.trainer.count", n)}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <span className="font-label text-label-sm text-light-on-surface-variant">{t("almaty.trainer.timerLabel")}</span>
          <div className="grid grid-cols-2 gap-2">
            {[true, false].map((on) => (
              <button
                key={String(on)}
                type="button"
                aria-pressed={timer === on}
                onClick={() => setTimer(on)}
                className={`py-2 rounded border font-label text-label-md transition-colors duration-state-change ${timer === on ? PICKED : IDLE}`}
              >
                {on ? t("almaty.trainer.timerOn", { s: timerSpan }) : t("almaty.trainer.timerOff")}
              </button>
            ))}
          </div>
        </div>
      </section>

      {available === 0 && <p className="font-body text-body-md text-light-on-surface-variant">{t("almaty.trainer.empty")}</p>}
      <button
        type="button"
        onClick={start}
        disabled={available === 0}
        className="w-full py-3.5 px-5 rounded bg-warning hover:opacity-95 text-on-warning font-label text-label-lg flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
      >
        <Icon name="play_arrow" />
        <span>{t("almaty.trainer.start")}</span>
      </button>
    </div>
  );
}
