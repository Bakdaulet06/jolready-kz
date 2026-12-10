import { Navigate } from "react-router-dom";
import { useProgress } from "../ProgressContext.ts";
import { currentSession } from "../logic/trainer.ts";
import SessionRunner from "../components/almaty/SessionRunner.tsx";

/**
 * The running training session (design tpl-almaty-situation → tpl-almaty-result → …).
 * The summary page closes the session; closing it here would re-render this page without a session
 * (→ back to the start screen) before the navigation lands.
 */
export default function AlmatyTrainRun() {
  const { almaty, answerSession } = useProgress();
  const session = currentSession(almaty);
  if (!session) return <Navigate to="/almaty/train" replace />;
  return (
    <div className="max-w-5xl w-full mx-auto px-4 md:px-8 py-6">
      <SessionRunner session={session} feedback onAnswer={answerSession} doneTo="/almaty/train/summary" />
    </div>
  );
}
