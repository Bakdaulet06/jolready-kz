import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { animate, motion, useReducedMotion } from "framer-motion";
import type { Scenario, ScenarioAnswer } from "../../types.ts";
import { useT } from "../../i18n/useT.ts";
import { checkScenarioAnswer } from "../../logic/checkAnswer.ts";
import SceneRenderer from "../scene/SceneRenderer.tsx";
import { planMotion, posesAt, type MotionPlan } from "../scene/motion.ts";
import Button from "../ui/Button.tsx";
import Feedback from "../ui/Feedback.tsx";
import SampleBadge from "../ui/SampleBadge.tsx";
import CarLegend from "./CarLegend.tsx";
import OrderControls from "./OrderControls.tsx";
import LaneControls from "./LaneControls.tsx";
import StopGoControls from "./StopGoControls.tsx";

// Leaflet is only needed on real-place scenarios: load it on demand.
const MiniMap = lazy(() => import("./MiniMap.tsx"));

type Props = {
  scenario: Scenario;
  onNext: () => void;
  /** Called on every check; `retry` = not the first try in this session (see CLAUDE.md Notes). */
  onResult?: (correct: boolean, retry: boolean) => void;
  /** Label of the "next" button in the feedback (default "Далее →"). */
  nextLabel?: string;
};

/**
 * Interaction + checking + feedback for one scenario (design tpl-l227): the scene on the left (7/12),
 * the controls, map and feedback on the right (5/12); stacked on phones.
 * Mount it with key={scenario.id}: a fresh mount = a fresh session. Every check is reported;
 * all but the first of a session are flagged `retry`, so retrying doesn't inflate readiness
 * but a correct retry still marks the step done.
 * After a check the cars drive (scene/motion.ts): on a wrong answer they stop where they meet,
 * then the scene flashes red (and shakes on a collision) or green, and only then the feedback shows.
 */
export default function ScenarioPlayer({ scenario, onNext, onResult, nextLabel }: Props) {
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
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <span className="font-mono text-label-sm text-light-on-surface-variant">
          {real ? t("steps.scenario.real", { place: pick(real.place) }) : t("steps.scenario.sample", { type: t(`scenarioType.${scenario.type}`) })}
        </span>
        <h2 className="font-headline text-headline-md text-light-on-surface">
          {pick(scenario.title)}
          <SampleBadge sample={scenario.sample} />
        </h2>
        <p className="font-body text-body-md text-light-on-surface-variant">
          {player && <>{t("scenario.yourCar", { label: player.label })} </>}
          {pick(scenario.prompt)}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 rounded border border-light-outline-variant bg-light-surface-container-low p-4 flex flex-col gap-3">
          <motion.div
            className="rounded overflow-hidden max-w-[640px] w-full mx-auto"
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
          <CarLegend cars={scene.cars} />
        </div>

        <div ref={feedbackRef} className="lg:col-span-5 flex flex-col gap-4">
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
            <div className="flex flex-col gap-2">
              <Suspense fallback={<div className="h-[150px] rounded border border-light-outline-variant bg-light-surface-container-low" />}>
                <MiniMap lat={real.lat} lng={real.lng} label={t("scenario.mapLabel", { place: pick(real.place) })} />
              </Suspense>
              <p className="font-body text-body-sm text-light-on-surface-variant">{t("scenario.mapCaption", { place: pick(real.place) })}</p>
            </div>
          )}

          {done && (
            <>
              <Feedback
                correct={!!result}
                title={result ? t("feedback.correct") : t("feedback.wrong")}
                rule={scenario.rule}
                fineId={scenario.fineId}
                risk={pick(scenario.risk)}
                size="sm"
              >
                <p>{pick(scenario.explanation)}</p>
                {!result && (
                  <p>
                    {t(`scenario.rightAnswer.${answer.type}`)}: <b>{rightAnswer}</b>
                  </p>
                )}
              </Feedback>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="secondary" size="md" onClick={retry}>
                  {t("feedback.retry")}
                </Button>
                <Button size="md" onClick={onNext}>
                  {nextLabel ?? t("feedback.next")}
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
