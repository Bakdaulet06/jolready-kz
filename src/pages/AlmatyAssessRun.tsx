import { Navigate } from "react-router-dom";
import type { AssessmentPhase } from "../types.ts";
import { useProgress } from "../ProgressContext.ts";
import { useT } from "../i18n/useT.ts";
import SessionRunner from "../components/almaty/SessionRunner.tsx";

/**
 * Pre / post test: the trainer's situations with the timer always on and no result screen in between
 * (the tests measure, the trainer teaches). The last answer closes the test → results.
 */
export default function AlmatyAssessRun({ phase }: { phase: AssessmentPhase }) {
  const { t } = useT();
  const { almaty, answerAssessment } = useProgress();
  const test = almaty.assessments[phase];
  if (!test) return <Navigate to="/almaty/assess" replace />;
  if (test.finishedAt !== undefined) return <Navigate to="/almaty/assess/results" replace />;
  return (
    <div className="max-w-5xl w-full mx-auto px-4 md:px-8 py-6">
      <SessionRunner
        session={test}
        feedback={false}
        onAnswer={(answer) => answerAssessment(phase, answer)}
        doneTo="/almaty/assess/results"
        kicker={t(`almaty.assess.${phase}Test`)}
      />
    </div>
  );
}
