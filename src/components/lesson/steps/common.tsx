import type { ReactNode } from "react";
import Button from "../../ui/Button.tsx";

export type FrameProps = {
  /** Header button (StepLayout) — usually "Далее →". */
  action?: ReactNode;
  /** Right side of the stage bar ("Вопрос 1 из 1"). */
  meta?: ReactNode;
  children: ReactNode;
};

export type AnswerOptions = {
  /** Record under this id instead of the step's (final-round questions). */
  unitId?: string;
  /** Not the first try (the scenario player's own retry flag). */
  retry?: boolean;
};

/** What every step component gets from the page that shows it (lesson step, module test). */
export type StepProps<S> = {
  step: S;
  /** Wraps the stage in the page's frame. A render function (not a component) so state survives re-renders. */
  frame: (props: FrameProps) => ReactNode;
  /** Records an answer: marks the step done and adds a readiness attempt. */
  answer: (correct: boolean, options?: AnswerOptions) => void;
  /** Marks a step without right/wrong as done (theory, a finished final round). */
  complete: () => void;
  onNext: () => void;
};

/** Stage heading: small mono kicker + headline. */
export function StageTitle({ kicker, children }: { kicker: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="font-mono text-label-sm text-light-on-surface-variant">{kicker}</span>
      <h2 className="font-headline text-headline-md text-light-on-surface">{children}</h2>
    </div>
  );
}

/** "Далее →" — in the header and under the stage, enabled once the step is answered. */
export function NextButton({ enabled, onClick, label, size = "md" }: { enabled: boolean; onClick: () => void; label: string; size?: "md" | "lg" }) {
  return (
    <Button size={size} onClick={onClick} disabled={!enabled}>
      {label}
    </Button>
  );
}
