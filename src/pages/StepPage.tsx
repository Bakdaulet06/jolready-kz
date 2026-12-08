import { useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { useProgress } from "../ProgressContext.ts";
import { course } from "../data/index.ts";
import { isDone, nextOpenStep, stepLocked, stepPath, stepWeight } from "../logic/progress.ts";
import StepLayout from "../components/lesson/StepLayout.tsx";
import StepView from "../components/lesson/steps/StepView.tsx";
import type { AnswerOptions, FrameProps } from "../components/lesson/steps/common.tsx";
import type { Lesson, Module, Step } from "../types.ts";

/**
 * /lessons/:moduleId/:lessonId/:stepId — finds the step in the data and shows its component inside
 * StepLayout. A locked step (theory not done yet) sends the learner to the lesson's theory.
 */
export default function StepPage() {
  const { moduleId, lessonId, stepId } = useParams();
  const { steps } = useProgress();

  const module = course.modules.find((m) => m.id === moduleId);
  const lesson = module?.lessons.find((l) => l.id === lessonId);
  const step = lesson?.steps.find((s) => s.id === stepId);
  if (!module) return <Navigate to="/lessons" replace />;
  if (!lesson || !step) return <Navigate to={`/lessons/${module.id}`} replace />;
  if (stepLocked(lesson, step.id, steps)) return <Navigate to={stepPath({ module, lesson, step: lesson.steps[0] })} replace />;

  // key: a new step is a fresh session (fresh answer state, fresh "first try").
  return <LessonStep key={step.id} module={module} lesson={lesson} step={step} />;
}

function LessonStep({ module, lesson, step }: { module: Module; lesson: Lesson; step: Step }) {
  const navigate = useNavigate();
  const { steps, answerStep, completeStep } = useProgress();
  // Only the first answer counts toward readiness: a step done before this visit is a retry.
  const [doneBefore] = useState(() => isDone(steps, step.id));

  // "Далее": the next step still to do (after "Повторить ошибки" only the reopened ones), else the lesson summary.
  const onNext = () => {
    const next = nextOpenStep(lesson, steps, step.id);
    navigate(next ? stepPath({ module, lesson, step: next }) : `/lessons/${module.id}/${lesson.id}/done`);
  };

  const answer = (correct: boolean, options: AnswerOptions = {}) =>
    answerStep({
      stepId: options.unitId ?? step.id,
      moduleId: module.id,
      weight: options.unitId ? 1 : stepWeight(step),
      correct,
      retry: doneBefore || !!options.retry,
    });

  const frame = (props: FrameProps) => <StepLayout module={module} lesson={lesson} step={step} {...props} />;

  return <StepView step={step} frame={frame} answer={answer} complete={() => completeStep(step.id)} onNext={onNext} />;
}
