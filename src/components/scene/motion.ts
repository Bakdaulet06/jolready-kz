// Pure planning for the after-answer animation: which cars drive, when, and where they meet.
// The player draws a frame with posesAt(plan, t); nothing here touches React.
import type { Scenario, ScenarioAnswer } from "../../types.ts";
import { SIZE, angleOf, carRoute, streamOf, waitingPoses, type Vec } from "./geometry.ts";

/** px per second. */
export const SPEED = 220;
/** How far past the junction cars keep driving: enough to leave the picture. */
const RUN_OUT = 260;
/** Head start between cars, as distance driven: right = the previous car has cleared the junction; wrong = they overlap. */
const GAP_OK = 200 / SPEED;
const GAP_BAD = 40 / SPEED;
/** Centre distance at which two cars count as meeting. */
const HIT = { collision: 30, nearMiss: 46 } as const;

export type Pose = { pos: Vec; angle: number };

export type MotionPlan = {
  /** Polyline per car, starting at its waiting position. */
  paths: Record<string, Vec[]>;
  /** When each driving car sets off (s). Cars not listed stay put. */
  starts: Record<string, number>;
  /** Total length of the animation (s). */
  end: number;
  /** Set when a wrong answer makes two cars meet: the animation freezes there. */
  hit?: { t: number; ids: [string, string] };
};

/** Only meetings the user can see count (cars that drove off the picture have left the scene). */
const inPicture = (p: Vec) => p.x > 0 && p.x < SIZE && p.y > 0 && p.y < SIZE;
const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);

function lengthOf(points: Vec[]): number {
  let l = 0;
  for (let i = 1; i < points.length; i++) l += dist(points[i - 1], points[i]);
  return l;
}

/** Position and heading `s` px along a polyline (clamped to its ends). */
export function poseAlong(points: Vec[], s: number): Pose {
  let left = Math.max(0, s);
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const seg = dist(a, b);
    if (left <= seg || i === points.length - 1) {
      const f = seg === 0 ? 0 : Math.min(1, left / seg);
      return {
        pos: { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f },
        angle: angleOf({ x: b.x - a.x, y: b.y - a.y }),
      };
    }
    left -= seg;
  }
  return { pos: points[0], angle: 0 };
}

/** Which cars drive, in what order, for this answer. */
function sequence(scenario: Scenario, given: ScenarioAnswer, correct: boolean): { ids: string[]; gap: number } {
  const cars = scenario.scene.cars;
  const player = cars.find((c) => c.isPlayer);
  // Cross traffic only: a neighbour waiting beside you (same side) stays put.
  const others = cars.filter((c) => !c.isPlayer && (!player || streamOf(c) !== streamOf(player))).map((c) => c.id);
  if (given.type === "order") {
    // Cars go in the order the user gave (when that is right, it is the right order).
    return { ids: given.order, gap: correct ? GAP_OK : GAP_BAD };
  }
  if (given.type === "stopgo") {
    // "Go": you set off into the traffic. "Stop": you wait, the cross traffic drives.
    const ids = given.action === "go" && player ? [player.id, ...others] : others;
    return { ids, gap: 0 };
  }
  return { ids: [], gap: 0 }; // lane: the coloured strip says it all; just the flash
}

/**
 * Build the animation for an answer. On a wrong answer the cars are stepped through time to find
 * the first moment two cars from different approaches meet; the animation stops there.
 */
export function planMotion(scenario: Scenario, given: ScenarioAnswer, correct: boolean): MotionPlan {
  const { scene } = scenario;
  const paths = drivePaths(scene);

  const { ids, gap } = sequence(scenario, given, correct);
  const starts: Record<string, number> = {};
  ids.forEach((id, i) => {
    if (paths[id]) starts[id] = i * gap;
  });
  const plan = withEnd({ paths, starts, end: 0 });
  if (correct || Object.keys(starts).length < 2) return plan;

  const near = HIT[scenario.wrongAnimation ?? "collision"];
  const stream = (id: string) => {
    const car = scene.cars.find((c) => c.id === id);
    return car ? streamOf(car) : undefined;
  };
  const firstHit = (p: MotionPlan): MotionPlan | undefined => {
    for (let t = 0; t <= p.end; t += 1 / 60) {
      const poses = posesAt(p, t);
      for (const a of Object.keys(p.starts)) {
        for (const b of Object.keys(p.paths)) {
          if (a === b || stream(a) === stream(b)) continue;
          if (inPicture(poses[a].pos) && dist(poses[a].pos, poses[b].pos) < near) return { ...p, end: t, hit: { t, ids: [a, b] } };
        }
      }
    }
  };

  // Everyone setting off together may miss each other (e.g. "go" into a gap that closes later):
  // then hold back either the player or the others a little until they meet.
  const player = scene.cars.find((c) => c.isPlayer)?.id;
  const delayed = (d: number, who: "player" | "others"): MotionPlan =>
    withEnd({
      paths,
      starts: Object.fromEntries(
        Object.entries(starts).map(([id, s]) => [id, s + ((id === player) === (who === "player") ? d : 0)]),
      ),
      end: 0,
    });
  const tries = given.type === "stopgo" ? 40 : 0;
  for (let i = 0; i <= tries; i++) {
    for (const who of ["player", "others"] as const) {
      const hit = firstHit(i === 0 ? plan : delayed(i * 0.05, who));
      if (hit) return hit;
    }
  }
  return plan;
}

function withEnd(plan: MotionPlan): MotionPlan {
  const driving = Object.keys(plan.starts);
  const end = driving.length ? Math.max(...driving.map((id) => plan.starts[id] + lengthOf(plan.paths[id]) / SPEED)) : 0;
  return { ...plan, end };
}

/** Every car's pose at time `t` (s). Cars that never drive keep their waiting pose. */
export function posesAt(plan: MotionPlan, t: number): Record<string, Pose> {
  const result: Record<string, Pose> = {};
  for (const [id, points] of Object.entries(plan.paths)) {
    const start = plan.starts[id];
    result[id] = poseAlong(points, start === undefined ? 0 : (t - start) * SPEED);
  }
  return result;
}


/** "Найди нарушителя": after the answer only the violator drives its route, off the picture. */
export function planSingleCar(scene: Scenario["scene"], carId: string): MotionPlan {
  const paths = drivePaths(scene);
  return withEnd({ paths, starts: paths[carId] ? { [carId]: 0 } : {}, end: 0 });
}

/** Polyline per vehicle from its waiting spot, through the junction and off the picture. */
export function drivePaths(scene: Scenario["scene"]): Record<string, Vec[]> {
  const waiting = waitingPoses(scene);
  const paths: Record<string, Vec[]> = {};
  for (const car of scene.cars) {
    const start = waiting[car.id].pos;
    paths[car.id] = [start, ...carRoute(scene, car, start, RUN_OUT).points];
  }
  return paths;
}
