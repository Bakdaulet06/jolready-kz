import { Navigate, useParams } from "react-router-dom";
import { useProgress } from "../ProgressContext.ts";
import { useT } from "../i18n/useT.ts";
import { course } from "../data/index.ts";
import { neighbourSteps, stepLocked, stepPath } from "../logic/progress.ts";
import StepLayout from "../components/lesson/StepLayout.tsx";
import Button from "../components/ui/Button.tsx";

/**
 * /lessons/:moduleId/:lessonId/:stepId — finds the step in the data and shows it in StepLayout.
 * A locked step (theory not done yet) sends the learner to the lesson's theory.
 * The stage per step type (steps/*) comes in the next build item.
 */
export default function StepPage() {
  const { moduleId, lessonId, stepId } = useParams();
  const { t } = useT();
  const { steps } = useProgress();

  const module = course.modules.find((m) => m.id === moduleId);
  const lesson = module?.lessons.find((l) => l.id === lessonId);
  const step = lesson?.steps.find((s) => s.id === stepId);
  if (!module) return <Navigate to="/lessons" replace />;
  if (!lesson || !step) return <Navigate to={`/lessons/${module.id}`} replace />;
  if (stepLocked(lesson, step.id, steps)) return <Navigate to={stepPath({ module, lesson, step: lesson.steps[0] })} replace />;

  const { next } = neighbourSteps(lesson, step.id);
  const nextTo = next ? stepPath({ module, lesson, step: next }) : `/lessons/${module.id}/${lesson.id}/done`;

  return (
    <StepLayout
      key={step.id}
      module={module}
      lesson={lesson}
      step={step}
      action={
        <Button size="md" to={nextTo}>
          {t("stepPage.next")}
        </Button>
      }
    >
      <p className="font-body text-body-md text-light-on-surface-variant">{t("stepPage.soon")}</p>
    </StepLayout>
  );
}
