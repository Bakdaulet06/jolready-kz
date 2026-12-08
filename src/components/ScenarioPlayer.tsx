import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { animate, motion, useReducedMotion } from "framer-motion";
import type { L10n, Scenario, ScenarioAnswer } from "../types.ts";
import { useT } from "../i18n/useT.ts";
import { checkScenarioAnswer } from "../logic/checkAnswer.ts";
import { formatKzt } from "../logic/money.ts";
import { fineById } from "../data/index.ts";
import SceneRenderer from "./scene/SceneRenderer.tsx";
import FeedbackPanel from "./FeedbackPanel.tsx";
import SampleBadge from "./SampleBadge.tsx";
import OrderControls from "./OrderControls.tsx";
import LaneControls from "./LaneControls.tsx";
import StopGoControls from "./StopGoControls.tsx";
import { planMotion, posesAt, type MotionPlan } from "./scene/motion.ts";

// Leaflet is only needed on real-place scenarios: load it on demand.
const MiniMap = lazy(() => import("./MiniMap.tsx"));

type Props = {
  scenario: Scenario;
  onNext: () => void;
  /** Called on every check; `retry` = not the first try in this session (see CLAUDE.md Notes). */
  onResult?: (correct: boolean, retry: boolean) => void;
};

/** "10 МРП · 43 250 ₸" in both languages, from the linked fine. TEMP until the item-5 restyle. */
function fineText(fineId: string | undefined): L10n | undefined {
  const fine = fineById(fineId);
  if (!fine) return undefined;
  if (fine.mrp === undefined) return fine.penalty;
  return { ru: `${fine.mrp} МРП · ${formatKzt(fine.mrp)}`, kz: `${fine.mrp} АЕК · ${formatKzt(fine.mrp)}` };
}

/**
 * Interaction + checking + feedback for one scenario (design screens 4–6):
 * scene on the left, title / controls / map on the right; stacked on phones.
 * Mount it with key={scenario.id}: a fresh mount = a fresh session. Every check is recorded;
 * all but the first of a session are flagged `retry`, so retrying doesn't inflate readiness
 * but a correct retry still marks the roadmap step done.
 * After a check the cars drive (scene/motion.ts): on a wrong answer they stop where they meet,
 * then the scene flashes red (and shakes on a collision) or green, and only then the feedback shows.
 */
export default function ScenarioPlayer({ scenario, onNext, onResult }: Props) {
  const { t, pick } = useT();
  const [picked, setPicked] = useState<string[]>([]); // order
  const [lane, setLane] = useState<string | null>(null); // lane
  const [result, setResult] = useState<boolean | null>(null);
  const [anim, setAnim] = useState<{ plan: MotionPlan; t: number; finished: boolean } | null>(null);
  const triedBefore = useRef(false);
  const reduceMotion = useReducedMotion();

  // Drive the clock while an animation is running.
  const plan = anim?.plan;
  const running = !!anim && !anim.finished;
  useEffect(() => {
    if (!plan || !running) return;
    const controls = animate(0, plan.end, {
      duration: plan.end,
      ease: "linear",
      onUpdate: (t) => setAnim((a) => a && { ...a, t }),
      onComplete: () => setAnim((a) => a && { ...a, t: plan.end, finished: true }),
    });
    return () => controls.stop();
  }, [plan, running]);

  const { scene, real, answer } = scenario;
  const answered = result !== null;
  const done = answered && !running; // feedback is shown once the animation has played

  // On phones the feedback lands under the scene, often below the fold: bring it into view.
  const feedbackRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (done && window.matchMedia("(max-width: 1023px)").matches) {
      feedbackRef.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "nearest" });
    }
  }, [done, reduceMotion]);
  const player = scene.cars.find((c) => c.isPlayer);
  const labelOf = (id: string) => scene.cars.find((c) => c.id === id)?.label ?? id;
  const laneLabel = (id: string) => pick(scene.lanes?.find((l) => l.id === id)?.label) || id;

  const submit = (given: ScenarioAnswer) => {
    const correct = checkScenarioAnswer(answer, given);
    setResult(correct);
    const motionPlan = planMotion(scenario, given, correct);
    const instant = !!reduceMotion || motionPlan.end === 0;
    setAnim({ plan: motionPlan, t: instant ? motionPlan.end : 0, finished: instant });
    onResult?.(correct, triedBefore.current);
    triedBefore.current = true;
  };

  const retry = () => {
    setPicked([]);
    setLane(null);
    setResult(null);
    setAnim(null);
  };

  const tapCar = (id: string) => setPicked((p) => (p.includes(id) ? p : [...p, id]));
  const outcome = answered ? (result ? "ok" : "bad") : undefined;
  const shake = done && !result && !!anim?.plan.hit && scenario.wrongAnimation !== "nearMiss" && !reduceMotion;

  // What to say under "Неверно": the right answer, in the scenario's own terms.
  const rightAnswer =
    answer.type === "order"
      ? answer.order.map(labelOf).join(" → ")
      : answer.type === "lane"
        ? laneLabel(answer.laneId)
        : t(`scenario.${answer.action}`);

  return (
    <div className="grid gap-x-8 gap-y-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:grid-rows-[auto_1fr] items-start">
      {/* Title block — on phones it sits above the scene; hidden after answering, like the design. */}
      {!answered && (
        <div className="lg:col-start-2 lg:row-start-1">
          <p className="label">{real ? t("scenario.realPlace") : t(`scenarioType.${scenario.type}`)}</p>
          <h1 className="text-2xl font-bold tracking-[-0.3px] mt-2 mb-2">
            {pick(scenario.title)}
            <SampleBadge sample={scenario.sample} />
          </h1>
          <p className="text-[15px] leading-[1.55] text-ink-2">
            {player && <>{t("scenario.yourCar", { label: player.label })} </>}
            {pick(scenario.prompt)}
          </p>
        </div>
      )}

      <motion.div
        className="lg:col-start-1 lg:row-start-1 lg:row-span-2 border border-line rounded-box overflow-hidden max-w-[640px] w-full"
        animate={shake ? { x: [0, -8, 8, -6, 6, -3, 0] } : { x: 0 }}
        transition={{ duration: 0.45 }}
      >
        <SceneRenderer
          scene={scene}
          label={pick(scenario.prompt)}
          badges={scenario.type === "order" ? Object.fromEntries(picked.map((id, i) => [id, i + 1])) : undefined}
          routes={outcome ?? "hidden"}
          onCarClick={scenario.type === "order" && !answered ? tapCar : undefined}
          // Frozen where the cars met; otherwise, once played, back to the starting picture.
          poses={anim && (running || anim.plan.hit) ? posesAt(anim.plan, anim.t) : undefined}
          flash={done && !reduceMotion ? outcome : undefined}
          laneSelect={
            scenario.type === "lane"
              ? {
                  selectedId: lane ?? undefined,
                  correctId: answer.type === "lane" ? answer.laneId : undefined,
                  result: outcome,
                  onSelect: answered ? undefined : setLane,
                }
              : undefined
          }
        />
      </motion.div>

      <div ref={feedbackRef} className={answered ? "lg:col-start-2 lg:row-start-1 lg:row-span-2" : "lg:col-start-2 lg:row-start-2"}>
        {!answered && scenario.type === "order" && (
          <OrderControls
            slots={scene.cars.length}
            pickedLabels={picked.map(labelOf)}
            onUndo={() => setPicked((p) => p.slice(0, -1))}
            onCheck={() => submit({ type: "order", order: picked })}
          />
        )}
        {!answered && scenario.type === "lane" && (
          <LaneControls
            lanes={scene.lanes ?? []}
            selectedId={lane}
            onSelect={setLane}
            onCheck={() => lane && submit({ type: "lane", laneId: lane })}
          />
        )}
        {!answered && scenario.type === "stopgo" && <StopGoControls onAnswer={(action) => submit({ type: "stopgo", action })} />}

        {real && !answered && (
          <div className="mt-7">
            <Suspense fallback={<div className="h-[150px] border border-line rounded-box bg-soft" />}>
              <MiniMap lat={real.lat} lng={real.lng} label={t("scenario.mapLabel", { place: pick(real.place) })} />
            </Suspense>
            <p className="text-[13px] text-muted mt-2">{t("scenario.mapCaption", { place: pick(real.place) })}</p>
          </div>
        )}

        {done && (
          <FeedbackPanel
            correct={result}
            explanation={scenario.explanation}
            rule={scenario.rule}
            fine={fineText(scenario.fineId)}
            risk={scenario.risk}
            onRetry={retry}
            onNext={onNext}
          >
            {!result && (
              <p className="mt-2 text-[15px]">
                {t(`scenario.rightAnswer.${answer.type}`)}: <b>{rightAnswer}</b>
              </p>
            )}
          </FeedbackPanel>
        )}
      </div>
    </div>
  );
}
