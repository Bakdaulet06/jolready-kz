import { useRef, useState } from "react";
import type { Scenario, ScenarioAnswer } from "../types.ts";
import { useT } from "../i18n/useT.ts";
import { useProgress } from "../ProgressContext.ts";
import { checkScenarioAnswer } from "../logic/checkAnswer.ts";
import SceneRenderer from "./scene/SceneRenderer.tsx";
import FeedbackPanel from "./FeedbackPanel.tsx";
import Button from "./ui/Button.tsx";

type Props = {
  scenario: Scenario;
  onNext: () => void;
};

/**
 * Interaction + checking + feedback for one scenario.
 * Mount it with key={scenario.id}: a fresh mount = a fresh session. Every check is recorded;
 * all but the first of a session are flagged `retry`, so retrying doesn't inflate readiness
 * but a correct retry still marks the roadmap step done.
 */
export default function ScenarioPlayer({ scenario, onNext }: Props) {
  const { t, pick } = useT();
  const { recordAttempt } = useProgress();
  const [picked, setPicked] = useState<string[]>([]);
  const [result, setResult] = useState<boolean | null>(null);
  const triedBefore = useRef(false);

  const { scene } = scenario;
  const done = result !== null;
  const player = scene.cars.find((c) => c.isPlayer);
  const labelOf = (id: string) => scene.cars.find((c) => c.id === id)?.label ?? id;

  const submit = (given: ScenarioAnswer) => {
    const correct = checkScenarioAnswer(scenario.answer, given);
    setResult(correct);
    recordAttempt({
      itemId: scenario.id,
      kind: "scenario",
      topicId: scenario.topicId,
      correct,
      ts: Date.now(),
      ...(triedBefore.current ? { retry: true } : {}),
    });
    triedBefore.current = true;
  };

  const retry = () => {
    setPicked([]);
    setResult(null);
  };

  // ---- order ----
  const isOrder = scenario.type === "order";
  const tapCar = (id: string) => setPicked((p) => (p.includes(id) ? p : [...p, id]));
  const badges = Object.fromEntries(picked.map((id, i) => [id, i + 1]));
  const allPicked = picked.length === scene.cars.length;

  return (
    <div className="grid gap-4">
      <div className="max-w-[520px] w-full border border-line rounded-box overflow-hidden">
        <SceneRenderer
          scene={scene}
          label={pick(scenario.prompt)}
          badges={isOrder ? badges : undefined}
          routes={done ? (result ? "ok" : "bad") : "hidden"}
          onCarClick={isOrder && !done ? tapCar : undefined}
        />
      </div>

      {player && <p className="text-[15px] text-ink-2">{t("scenario.yourCar", { label: player.label })}</p>}

      {isOrder && !done && (
        <div className="max-w-[340px]">
          <p className="label">{t("scenario.yourOrder")}</p>
          <div className="flex gap-2 mt-2.5 mb-[18px]" aria-live="polite">
            {scene.cars.map((_, i) => {
              const id = picked[i];
              return (
                <span
                  key={i}
                  className={`w-[34px] h-[34px] grid place-items-center rounded-[6px] font-bold border ${
                    id ? "bg-ink text-white border-ink" : "border-line"
                  }`}
                >
                  {id ? labelOf(id) : ""}
                </span>
              );
            })}
          </div>
          <div className="grid grid-cols-[auto_1fr] gap-2">
            <Button variant="line" onClick={() => setPicked((p) => p.slice(0, -1))} disabled={picked.length === 0}>
              {t("scenario.undo")}
            </Button>
            <Button variant="accent" onClick={() => submit({ type: "order", order: picked })} disabled={!allPicked}>
              {t("scenario.check")}
            </Button>
          </div>
        </div>
      )}

      {/* lane and stopgo interactions arrive on Day 2 */}
      {!isOrder && !done && <p className="sub">{t("scenario.typeNotReady")}</p>}

      {done && (
        <div className="max-w-[480px]">
          <FeedbackPanel
            correct={result}
            explanation={scenario.explanation}
            rule={scenario.rule}
            fine={scenario.fine}
            risk={scenario.risk}
            onRetry={retry}
            onNext={onNext}
          >
            {!result && scenario.answer.type === "order" && (
              <p className="mt-2 text-[15px]">
                {t("scenario.correctOrder")}: <b>{scenario.answer.order.map(labelOf).join(" → ")}</b>
              </p>
            )}
          </FeedbackPanel>
        </div>
      )}
    </div>
  );
}
