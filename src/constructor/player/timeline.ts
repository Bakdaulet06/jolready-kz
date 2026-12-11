// Layer 5 — the player's timeline (pure). Solver steps become time ranges: the participants of one step set off
// together and drive their paths (off the picture for vehicles, across the zebra for pedestrians); the next step
// starts when the slowest of them is done. Participants on red never move.
// Poses reuse the lesson player's motion helpers (components/scene/motion.ts), so both players drive alike.
import { poseAlong, SPEED } from "../../components/scene/motion.ts";
import { isPedestrian, type ConstructorScene, type Participant } from "../model/scene.ts";
import { geometryOf, pedestrianPath, pedestrianPosition, type CanvasGeometry, type Vec } from "../render/geometry.ts";
import { pathOf } from "../render/registry.ts";
import type { Pose } from "../render/types.ts";

/** Walking speed, px per second. */
export const PED_SPEED = 70;
/** How far vehicles drive past the junction: enough to leave the 560 × 440 picture. */
export const RUN_OUT = 320;

export type StepRange = { start: number; end: number };

export type Timeline = {
  /** Polyline per moving participant, from where it stands now. */
  paths: Record<string, Vec[]>;
  starts: Record<string, number>;
  speeds: Record<string, number>;
  steps: StepRange[];
  end: number;
};

const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);
export function lengthOf(points: Vec[]): number {
  let l = 0;
  for (let i = 1; i < points.length; i++) l += dist(points[i - 1], points[i]);
  return l;
}

function animationPath(g: CanvasGeometry, p: Participant): Vec[] {
  if (isPedestrian(p)) {
    const path = pedestrianPath(g, p);
    return [pedestrianPosition(g, p), path[path.length - 1]];
  }
  return pathOf(g, p, RUN_OUT);
}

export function buildTimeline(scene: ConstructorScene, steps: string[][]): Timeline {
  const g = geometryOf(scene);
  const paths: Record<string, Vec[]> = {};
  const starts: Record<string, number> = {};
  const speeds: Record<string, number> = {};
  const ranges: StepRange[] = [];
  let t = 0;
  for (const ids of steps) {
    let duration = 0;
    for (const id of ids) {
      const p = scene.participants.find((x) => x.id === id);
      if (!p) continue;
      paths[id] = animationPath(g, p);
      speeds[id] = isPedestrian(p) ? PED_SPEED : SPEED;
      starts[id] = t;
      duration = Math.max(duration, lengthOf(paths[id]) / speeds[id]);
    }
    ranges.push({ start: t, end: t + duration });
    t += duration;
  }
  return { paths, starts, speeds, steps: ranges, end: t };
}

/** Where every moving participant is at time `t` (s). Those not in the timeline keep their own spot. */
export function posesAt(tl: Timeline, t: number): Record<string, Pose> {
  const poses: Record<string, Pose> = {};
  for (const [id, points] of Object.entries(tl.paths)) {
    poses[id] = poseAlong(points, (t - tl.starts[id]) * tl.speeds[id]);
  }
  return poses;
}

/**
 * Which step is shown at `t`. At a boundary between two steps, "end" means the step that just finished
 * (paused after «Следующий шаг»), "start" the one about to run (while playing).
 */
export function stepAt(tl: Timeline, t: number, at: "start" | "end"): number {
  if (tl.steps.length === 0) return -1;
  const i = tl.steps.findIndex((s) => (at === "end" ? t <= s.end + 1e-9 : t < s.end - 1e-9));
  return i === -1 ? tl.steps.length - 1 : i;
}

/** Where «Следующий шаг» stops: the end of the step running at `t`, or of the next one at a boundary. */
export function nextStop(tl: Timeline, t: number): number {
  const s = tl.steps.find((r) => r.end > t + 1e-9);
  return s ? s.end : tl.end;
}

/** 0…1: how much of step `i` has been played at `t`. */
export function stepProgress(tl: Timeline, t: number, i: number): number {
  const s = tl.steps[i];
  if (!s) return 0;
  if (s.end <= s.start) return t >= s.end ? 1 : 0;
  return Math.min(1, Math.max(0, (t - s.start) / (s.end - s.start)));
}
