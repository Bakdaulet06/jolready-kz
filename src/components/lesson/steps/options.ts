// Answer option colours, shared by the step components.

export type OptionState = "idle" | "selected" | "right" | "wrong" | "dim";

/** Answer option colours from the design: neutral, picked (yellow), right (green), wrong (red). */
export function optionClass(state: OptionState): string {
  switch (state) {
    case "selected":
      return "border-warning bg-warning-container text-on-warning-container";
    case "right":
      return "border-success bg-success-container text-on-success-container";
    case "wrong":
      return "border-light-error bg-light-error-container text-light-on-error-container";
    case "dim":
      return "border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface";
    default:
      return "border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low text-light-on-surface";
  }
}

/** After an answer: the right option green, the wrong pick red, the rest plain. */
export function resultState(isRight: boolean, isPicked: boolean, answered: boolean, selected = false): OptionState {
  if (!answered) return selected ? "selected" : "idle";
  if (isRight) return "right";
  if (isPicked) return "wrong";
  return "dim";
}
