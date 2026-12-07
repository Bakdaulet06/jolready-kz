import { lazy, Suspense, useRef, useState } from "react";
import type { Scenario, ScenarioAnswer } from "../types.ts";
import { useT } from "../i18n/useT.ts";
import { useProgress } from "../ProgressContext.ts";
import { checkScenarioAnswer } from "../logic/checkAnswer.ts";
import SceneRenderer from "./scene/SceneRenderer.tsx";
import FeedbackPanel from "./FeedbackPanel.tsx";
import SampleBadge from "./SampleBadge.tsx";
import OrderControls from "./OrderControls.tsx";
import LaneControls from "./LaneControls.tsx";
import StopGoControls from "./StopGoControls.tsx";

// Leaflet is only needed on real-place scenarios: load it on demand.
const MiniMap = lazy(() => import("./MiniMap.tsx"));

type Props = {
  scenario: Scenario;
  onNext: () => void;
};

/**
 * Interaction + checking + feedback for one scenario (design screens 4–6):
 * scene on the left, title / controls / map on the right; stacked on phones.
 * Mount it with key={scenario.id}: a fresh mount = a fresh session. Every check is recorded;
 * all but the first of a session are flagged `retry`, so retrying doesn't inflate readiness
 * but a correct retry still marks the roadmap step done.
 */
export default function ScenarioPlayer({ scenario, onNext }: Props) {
  const { t, pick } = useT();
  const { recordAttempt } = useProgress();
  const [picked, setPicked] = useState<string[]>([]); // order
  const [lane, setLane] = useState<string | null>(null); // lane
  const [result, setResult] = useState<boolean | null>(null);
  const triedBefore = useRef(false);

  const { scene, real, answer } = scenario;
  const done = result !== null;
  const player = scene.cars.find((c) => c.isPlayer);
  const labelOf = (id: string) => scene.cars.find((c) => c.id === id)?.label ?? id;
  const laneLabel = (id: string) => pick(scene.lanes?.find((l) => l.id === id)?.label) || id;

  const submit = (given: ScenarioAnswer) => {
    const correct = checkScenarioAnswer(answer, given);
    setResult(correct);
    recordAttempt({
      itemId: scenario.id,
      kind: "scenario",
      topicId: scenario.topicId,
      correct,
      ...(triedBefore.current ? { retry: true } : {}),
    });
    triedBefore.current = true;
  };

  const retry = () => {
    setPicked([]);
    setLane(null);
    setResult(null);
  };

  const tapCar = (id: string) => setPicked((p) => (p.includes(id) ? p : [...p, id]));
  const outcome = done ? (result ? "ok" : "bad") : undefined;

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
      {!done && (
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

      <div className="lg:col-start-1 lg:row-start-1 lg:row-span-2 border border-line rounded-box overflow-hidden max-w-[640px] w-full">
        <SceneRenderer
          scene={scene}
          label={pick(scenario.prompt)}
          badges={scenario.type === "order" ? Object.fromEntries(picked.map((id, i) => [id, i + 1])) : undefined}
          routes={outcome ?? "hidden"}
          onCarClick={scenario.type === "order" && !done ? tapCar : undefined}
          laneSelect={
            scenario.type === "lane"
              ? {
                  selectedId: lane ?? undefined,
                  correctId: answer.type === "lane" ? answer.laneId : undefined,
                  result: outcome,
                  onSelect: done ? undefined : setLane,
                }
              : undefined
          }
        />
      </div>

      <div className={done ? "lg:col-start-2 lg:row-start-1 lg:row-span-2" : "lg:col-start-2 lg:row-start-2"}>
        {!done && scenario.type === "order" && (
          <OrderControls
            slots={scene.cars.length}
            pickedLabels={picked.map(labelOf)}
            onUndo={() => setPicked((p) => p.slice(0, -1))}
            onCheck={() => submit({ type: "order", order: picked })}
          />
        )}
        {!done && scenario.type === "lane" && (
          <LaneControls
            lanes={scene.lanes ?? []}
            selectedId={lane}
            onSelect={setLane}
            onCheck={() => lane && submit({ type: "lane", laneId: lane })}
          />
        )}
        {!done && scenario.type === "stopgo" && <StopGoControls onAnswer={(action) => submit({ type: "stopgo", action })} />}

        {real && !done && (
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
            fine={scenario.fine}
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
