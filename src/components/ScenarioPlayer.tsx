import { useRef, useState } from "react";
import type { Scenario, ScenarioAnswer } from "../types.ts";
import { useT } from "../i18n/useT.ts";
import { useProgress } from "../ProgressContext.ts";
import { checkScenarioAnswer } from "../logic/checkAnswer.ts";
import SceneRenderer from "./scene/SceneRenderer.tsx";
import FeedbackPanel from "./FeedbackPanel.tsx";

type Props = {
  scenario: Scenario;
  onNext: () => void;
};

/**
 * Interaction + checking + feedback for one scenario.
 * Mount it with key={scenario.id}: a fresh mount = a fresh session, and only the
 * first attempt of a session is recorded, so retrying doesn't inflate readiness.
 */
export default function ScenarioPlayer({ scenario, onNext }: Props) {
  const { t, pick } = useT();
  const { recordAttempt } = useProgress();
  const [picked, setPicked] = useState<string[]>([]);
  const [result, setResult] = useState<boolean | null>(null);
  const recorded = useRef(false);

  const { scene } = scenario;
  const done = result !== null;
  const player = scene.cars.find((c) => c.isPlayer);
  const labelOf = (id: string) => scene.cars.find((c) => c.id === id)?.label ?? id;

  const submit = (given: ScenarioAnswer) => {
    const correct = checkScenarioAnswer(scenario.answer, given);
    setResult(correct);
    if (!recorded.current) {
      recorded.current = true;
      recordAttempt({ itemId: scenario.id, kind: "scenario", topicId: scenario.topicId, correct, ts: Date.now() });
    }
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
      <div className="rounded-2xl overflow-hidden bg-card max-w-[480px] w-full">
        <SceneRenderer
          scene={scene}
          label={pick(scenario.prompt)}
          badges={isOrder ? badges : undefined}
          badgeTone={done ? (result ? "ok" : "bad") : "pending"}
          onCarClick={isOrder && !done ? tapCar : undefined}
        />
      </div>

      {player && <p className="text-sm opacity-70">{t("scenario.yourCar", { label: player.label })}</p>}

      {isOrder && !done && (
        <div className="grid gap-3">
          <p className="text-sm" aria-live="polite">
            {t("scenario.picked", { n: picked.length, total: scene.cars.length })}
            {picked.length > 0 && <span className="ml-2 font-semibold">{picked.map(labelOf).join(" → ")}</span>}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setPicked((p) => p.slice(0, -1))}
              disabled={picked.length === 0}
              className="min-h-11 px-4 rounded-xl border-2 border-asphalt font-semibold disabled:opacity-30"
            >
              {t("scenario.undo")}
            </button>
            <button
              type="button"
              onClick={() => submit({ type: "order", order: picked })}
              disabled={!allPicked}
              className="min-h-11 px-6 rounded-xl bg-road text-asphalt font-bold disabled:opacity-40"
            >
              {t("scenario.check")}
            </button>
          </div>
        </div>
      )}

      {/* lane and stopgo interactions arrive on Day 2 */}
      {!isOrder && !done && <p className="rounded-xl bg-card p-3 text-sm opacity-70">{t("scenario.typeNotReady")}</p>}

      {done && (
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
            <p className="mb-2 text-sm">
              {t("scenario.correctOrder")}: <span className="font-bold">{scenario.answer.order.map(labelOf).join(" → ")}</span>
            </p>
          )}
        </FeedbackPanel>
      )}
    </div>
  );
}
