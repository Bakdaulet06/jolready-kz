import Icon from "./Icon.tsx";

export type DotState = "done" | "current" | "open" | "locked";
type Size = "sm" | "md" | "lg";

const BOX: Record<Size, string> = { sm: "w-4 h-4", md: "w-5 h-5", lg: "w-6 h-6" };
const CHECK: Record<Size, number> = { sm: 11, md: 13, lg: 15 };
const LOCK: Record<Size, number> = { sm: 16, md: 16, lg: 14 };

/**
 * Status marker used in every checklist: black circle with ✓ (done), yellow ring (current),
 * empty circle (open), lock (locked).
 */
export default function StepStatusDot({ state, size = "sm" }: { state: DotState; size?: Size }) {
  if (state === "done") {
    return (
      <span className={`${BOX[size]} rounded-full bg-light-on-surface text-light-surface-container-lowest flex items-center justify-center shrink-0`}>
        <Icon name="check" size={CHECK[size]} />
      </span>
    );
  }
  if (state === "current") {
    return <span className={`block ${BOX[size]} rounded-full bg-light-surface-container-lowest border-4 border-warning shrink-0`} />;
  }
  if (state === "locked") {
    return <Icon name="lock" size={LOCK[size]} className="shrink-0" />;
  }
  return <span className={`block ${BOX[size]} rounded-full bg-light-surface-container-lowest border border-light-outline shrink-0`} />;
}
