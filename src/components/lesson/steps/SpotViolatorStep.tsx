import { useEffect, useState } from "react";
import { animate, useReducedMotion } from "framer-motion";
import type { SpotViolatorStep as Step } from "../../../types.ts";
import { useT } from "../../../i18n/useT.ts";
import { checkViolator } from "../../../logic/checkAnswer.ts";
import SceneRenderer from "../../scene/SceneRenderer.tsx";
import { planSingleCar, posesAt, type MotionPlan } from "../../scene/motion.ts";
import Feedback from "../../ui/Feedback.tsx";
import { NextButton, StageTitle, type StepProps } from "./common.tsx";
import { optionClass, resultState } from "./options.ts";

/**
 * Найди нарушителя (design tpl-l225): tap a car on the scene (or in the list). The tap is the answer;
 * then the violator drives its route (red), the scene flashes, and the feedback shows.
 */
export default function SpotViolatorStep({ step, frame, answer, onNext }: StepProps<Step>) {
  const { t, pick } = useT();
  const reduceMotion = useReducedMotion();
  const [chosen, setChosen] = useState<string | null>(null);
  const [anim, setAnim] = useState<{ plan: MotionPlan; t: number; finished: boolean } | null>(null);
  const { scene, violator } = step;
  const answered = chosen !== null;
  const correct = answered && checkViolator(step, chosen);

  // Same clock as the scenario player.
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
  const done = answered && !running;

  const choose = (carId: string) => {
    if (answered) return;
    setChosen(carId);
    const p = planSingleCar(scene, violator);
    const instant = !!reduceMotion || p.end === 0;
    setAnim({ plan: p, t: instant ? p.end : 0, finished: instant });
    answer(checkViolator(step, carId));
  };

  const violatorLabel = scene.cars.find((c) => c.id === violator)?.label ?? violator;

  return frame({
    action: <NextButton enabled={done} onClick={onNext} label={t("steps.next")} />,
    meta: t("steps.violator.meta"),
    children: (
      <div className="flex flex-col gap-6">
        <StageTitle kicker={t("steps.violator.kicker")}>{pick(step.prompt)}</StageTitle>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 rounded border border-light-outline-variant bg-light-surface-container-low p-4">
            <div className="rounded overflow-hidden max-w-[640px] w-full mx-auto">
              <SceneRenderer
                scene={scene}
                label={pick(step.prompt)}
                onCarClick={answered ? undefined : choose}
                routes={answered ? "alert" : "hidden"}
                routeCars={[violator]}
                alertCars={answered ? [violator] : undefined}
                // While driving the violator moves; afterwards the picture returns to the start.
                poses={anim && running ? posesAt(anim.plan, anim.t) : undefined}
                flash={done && !reduceMotion ? (correct ? "ok" : "bad") : undefined}
              />
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col gap-4">
            <div className="p-4 rounded border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-3">
              <span className="font-label text-label-sm text-light-on-surface">{t("steps.violator.pick")}</span>
              {scene.cars.map((car) => (
                <button
                  key={car.id}
                  type="button"
                  disabled={answered}
                  onClick={() => choose(car.id)}
                  className={`p-3 rounded border text-left font-body text-body-sm transition-colors duration-state-change ${optionClass(resultState(car.id === violator, car.id === chosen, answered))}`}
                >
                  {t("steps.violator.car", { label: car.label, from: t(`car.from.${car.from}`), turn: t(`car.turn.${car.turn}`) })}
                </button>
              ))}
            </div>
            {done && (
              <Feedback
                correct={correct}
                title={correct ? t("steps.violator.ok", { label: violatorLabel }) : t("steps.violator.bad", { label: violatorLabel })}
                rule={step.rule}
                fineId={step.fineId}
                size="sm"
              >
                <p>{pick(step.explanation)}</p>
              </Feedback>
            )}
          </div>
        </div>
      </div>
    ),
  });
}
