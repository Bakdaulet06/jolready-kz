import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import type { Action, AlmatyAnswer, TrainerSession } from "../../types.ts";
import { useT } from "../../i18n/useT.ts";
import { almatyScenarioById } from "../../data/index.ts";
import { makeAnswer, nextIndex } from "../../logic/trainer.ts";
import TrainerSituation from "./TrainerSituation.tsx";
import TrainerResult from "./TrainerResult.tsx";

type Props = {
  session: TrainerSession;
  /** true = the result screen after each situation (training); false = straight on to the next (tests). */
  feedback: boolean;
  onAnswer: (answer: AlmatyAnswer) => void;
  /** Where to go when every situation is answered (and for «К итогу»). */
  doneTo: string;
  /** Small label before the counter (e.g. «Базовый тест»). */
  kicker?: string;
};

/**
 * Plays a session: timed situation → (result →) next situation … → `doneTo`.
 * Shared by the trainer and the pre / post tests. The session lives in progress storage,
 * so a reload continues with the next unanswered situation.
 */
export default function SessionRunner({ session, feedback, onAnswer, doneTo, kicker }: Props) {
  const { t } = useT();
  const navigate = useNavigate();
  /** Index of the answer whose result is on screen; null = show the next situation. */
  const [resultOf, setResultOf] = useState<number | null>(null);
  const total = session.scenarioIds.length;

  if (feedback && resultOf !== null && session.answers[resultOf]) {
    const answer = session.answers[resultOf];
    const scenario = almatyScenarioById(answer.scenarioId);
    const n = resultOf + 2;
    if (scenario) {
      return (
        <TrainerResult
          key={resultOf}
          scenario={scenario}
          answer={answer}
          nextLabel={n <= total ? t("almaty.result.next", { n, total }) : undefined}
          onNext={() => setResultOf(null)}
          onSummary={() => navigate(doneTo)}
        />
      );
    }
  }

  const index = nextIndex(session);
  const scenario = index < total ? almatyScenarioById(session.scenarioIds[index]) : undefined;
  if (!scenario) return <Navigate to={doneTo} replace />;

  const decide = (action: Action | null, reactionMs: number) => {
    onAnswer(makeAnswer(scenario, action, reactionMs, Date.now()));
    if (feedback) setResultOf(index);
  };

  return (
    <TrainerSituation
      key={`${session.id}-${index}`}
      scenario={scenario}
      n={index + 1}
      total={total}
      timer={session.timer}
      kicker={kicker}
      onDecide={decide}
    />
  );
}
