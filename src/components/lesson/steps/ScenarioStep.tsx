import { useState } from "react";
import type { ScenarioStep as Step } from "../../../types.ts";
import { useT } from "../../../i18n/useT.ts";
import { scenarioById } from "../../../data/index.ts";
import ScenarioPlayer from "../../scenario/ScenarioPlayer.tsx";
import { NextButton, type StepProps } from "./common.tsx";

/** Ситуация (design tpl-l227): the animated scenario player, unchanged in behaviour. */
export default function ScenarioStep({ step, frame, answer, onNext }: StepProps<Step>) {
  const { t, pick } = useT();
  const [answered, setAnswered] = useState(false);
  const scenario = scenarioById(step.scenarioId);
  if (!scenario) return frame({ children: null });

  return frame({
    action: <NextButton enabled={answered} onClick={onNext} label={t("steps.next")} />,
    meta: scenario.real ? pick(scenario.real.place) : t(`scenarioType.${scenario.type}`),
    children: (
      <ScenarioPlayer
        key={scenario.id}
        scenario={scenario}
        onNext={onNext}
        nextLabel={t("steps.next")}
        onResult={(correct, retry) => {
          setAnswered(true);
          answer(correct, { retry });
        }}
      />
    ),
  });
}
