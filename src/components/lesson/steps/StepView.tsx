import type { Step } from "../../../types.ts";
import type { StepProps } from "./common.tsx";
import TheoryStep from "./TheoryStep.tsx";
import TrueFalseStep from "./TrueFalseStep.tsx";
import SignMatchStep from "./SignMatchStep.tsx";
import McqStep from "./McqStep.tsx";
import SpotViolatorStep from "./SpotViolatorStep.tsx";
import FineStep from "./FineStep.tsx";
import ScenarioStep from "./ScenarioStep.tsx";
import FinalRoundStep from "./FinalRoundStep.tsx";

/** One component per step type: adding a lesson never needs code changes. */
export default function StepView(props: StepProps<Step>) {
  const { step } = props;
  switch (step.type) {
    case "theory":
      return <TheoryStep {...props} step={step} />;
    case "truefalse":
      return <TrueFalseStep {...props} step={step} />;
    case "signMatch":
      return <SignMatchStep {...props} step={step} />;
    case "mcq":
      return <McqStep {...props} step={step} />;
    case "spotViolator":
      return <SpotViolatorStep {...props} step={step} />;
    case "fine":
      return <FineStep {...props} step={step} />;
    case "scenario":
      return <ScenarioStep {...props} step={step} />;
    case "finalRound":
      return <FinalRoundStep {...props} step={step} />;
  }
}
