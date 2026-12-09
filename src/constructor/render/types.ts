import type { Participant } from "../model/scene.ts";
import type { CanvasGeometry, Vec } from "./geometry.ts";

/** Animation frame for one participant (same shape as the lesson player's poses). */
export type Pose = { pos: Vec; angle: number };

export type ElementProps<P extends Participant = Participant> = {
  p: P;
  g: CanvasGeometry;
  /** Animation frame; without it the participant stands in its waiting spot. */
  pose?: Pose;
  selected: boolean;
  highlighted: boolean;
  badge?: number;
  onSelect?: () => void;
};
