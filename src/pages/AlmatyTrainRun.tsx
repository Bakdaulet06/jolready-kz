import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import type { Action } from "../types.ts";
import { useProgress } from "../ProgressContext.ts";
import { useT } from "../i18n/useT.ts";
import { almatyScenarioById } from "../data/index.ts";
import { currentSession, makeAnswer, nextIndex } from "../logic/trainer.ts";
import TrainerSituation from "../components/almaty/TrainerSituation.tsx";
import TrainerResult from "../components/almaty/TrainerResult.tsx";

/**
 * The running session: timed situation → result → next situation … (design tpl-almaty-situation, tpl-almaty-result).
 * The session lives in progress storage, so a reload continues with the next unanswered situation.
 */
export default function AlmatyTrainRun() {
  const { t } = useT();
  const navigate = useNavigate();
  const { almaty, answerSession } = useProgress();
  const session = currentSession(almaty);
  /** Index of the answer whose result is on screen; null = show the next situation. */
  const [resultOf, setResultOf] = useState<number | null>(null);

  if (!session) return <Navigate to="/almaty/train" replace />;

  const total = session.scenarioIds.length;
  // The summary page closes the session; closing it here would re-render this page without a session
  // (→ back to the start screen) before the navigation lands.
  const toSummary = () => navigate("/almaty/train/summary");

  if (resultOf !== null && session.answers[resultOf]) {
    const answer = session.answers[resultOf];
    const scenario = almatyScenarioById(answer.scenarioId);
    const n = resultOf + 2;
    if (scenario) {
      return (
        <div className="max-w-5xl w-full mx-auto px-4 md:px-8 py-6">
          <TrainerResult
            key={resultOf}
            scenario={scenario}
            answer={answer}
            nextLabel={n <= total ? t("almaty.result.next", { n, total }) : undefined}
            onNext={() => setResultOf(null)}
            onSummary={toSummary}
          />
        </div>
      );
    }
  }

  const index = nextIndex(session);
  const scenario = index < total ? almatyScenarioById(session.scenarioIds[index]) : undefined;
  if (!scenario) return <Navigate to="/almaty/train/summary" replace />;

  const decide = (action: Action | null, reactionMs: number) => {
    answerSession(makeAnswer(scenario, action, reactionMs, Date.now()));
    setResultOf(index);
  };

  return (
    <div className="max-w-5xl w-full mx-auto px-4 md:px-8 py-6">
      <TrainerSituation key={`${session.id}-${index}`} scenario={scenario} n={index + 1} total={total} timer={session.timer} onDecide={decide} />
    </div>
  );
}
