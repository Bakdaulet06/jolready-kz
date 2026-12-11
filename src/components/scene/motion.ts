// Pure planning for the after-answer animation: which cars drive, when, and where they meet.
// The player draws a frame with posesAt(plan, t); nothing here touches React.
import type { Action, OutcomeAnimation, Scenario, ScenarioAnswer, Scene } from "../../types.ts";
import {
  CAR_L,
  CROSSWALK_MID,
  SIZE,
  angleOf,
  approachCoords,
  approachPoint,
  carLength,
  carRoute,
  laneChangeRoute,
  overtakeRoute,
  pedestrianId,
  pedestrianSpot,
  roadFor,
  roadWidth,
  streamOf,
  vehicleAhead,
  waitingPoses,
  type Vec,
} from "./geometry.ts";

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
  /** px/s for movers that aren't vehicles (pedestrians); default SPEED. */
  speeds?: Record<string, number>;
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
  const end = driving.length ? Math.max(...driving.map((id) => plan.starts[id] + lengthOf(plan.paths[id]) / speedOf(plan, id))) : 0;
  return { ...plan, end };
}

const speedOf = (plan: MotionPlan, id: string) => plan.speeds?.[id] ?? SPEED;

/** Every car's pose at time `t` (s). Cars that never drive keep their waiting pose. */
export function posesAt(plan: MotionPlan, t: number): Record<string, Pose> {
  const result: Record<string, Pose> = {};
  for (const [id, points] of Object.entries(plan.paths)) {
    const start = plan.starts[id];
    result[id] = poseAlong(points, start === undefined ? 0 : (t - start) * speedOf(plan, id));
  }
  return result;
}


/** "Найди нарушителя": after the answer only the violator drives its route, off the picture. */
export function planSingleCar(scene: Scenario["scene"], carId: string): MotionPlan {
  const paths = drivePaths(scene);
  return withEnd({ paths, starts: paths[carId] ? { [carId]: 0 } : {}, end: 0 });
}

// ---------- Almaty trainer: the outcome of a chosen action ----------

/** Walking pace, px/s. */
const PED_SPEED = 70;
/** Other people's scooters ride slower than cars (the player's own keeps the usual pace). */
const SCOOTER_SPEED = 130;
/** Pedestrian body length, for the meeting distance. */
const PED_L = 20;
/** Latest delay tried when looking for the meeting a wrong outcome shows (s). */
const MAX_DELAY = 3;

/**
 * Pedestrians whose crosswalk the player's path goes over walk across it, over the player's line,
 * from their spot to the far kerb. Pedestrians elsewhere stand still.
 */
function walkingPedestrians(scene: Scene, playerPath: Vec[]): Record<string, Vec[]> {
  const result: Record<string, Vec[]> = {};
  const samples: Vec[] = [];
  const total = lengthOf(playerPath);
  for (let s = 0; s <= total; s += 4) samples.push(poseAlong(playerPath, s).pos);
  for (const cw of scene.crosswalks ?? []) {
    if (!cw.pedestrian) continue;
    const half = roadWidth(roadFor(scene, cw.at)) / 2;
    const crossing = samples
      .map((p) => approachCoords(scene, cw.at, p))
      .find((c) => Math.abs(c.along - CROSSWALK_MID) < 4 && Math.abs(c.across) <= half);
    if (!crossing) continue;
    const spot = pedestrianSpot(scene, cw.at);
    const from = approachCoords(scene, cw.at, spot).across;
    const towards = crossing.across >= from ? 1 : -1;
    result[pedestrianId(cw.at)] = [spot, approachPoint(scene, cw.at, CROSSWALK_MID, towards * (half + 14))];
  }
  return result;
}

/**
 * The trainer's result animation for a chosen action (CLAUDE.md "Trainer logic").
 * - The player: proceed = drives its route; changeLane = moves into `changeLaneTo`, then on;
 *   brake / yield / wait / stop = waits.
 * - Everyone else drives; pedestrians in the player's way walk across.
 * - "safe": a waiting player sets off once the others are through.
 * - "collision" / "nearMiss": the start times are nudged until the player meets someone (any stream: a bus
 *   in the BRT lane beside you counts); the animation stops there. Meeting distance grows with body length.
 */
export function planOutcome(
  input: { scene: Scene; changeLaneTo?: number },
  action: Action,
  animation: OutcomeAnimation,
): MotionPlan {
  const { scene } = input;
  const paths = drivePaths(scene);
  const player = scene.cars.find((c) => c.isPlayer);
  if (!player) return withEnd({ paths, starts: {}, end: 0 });
  if (action === "changeLane" && input.changeLaneTo) {
    paths[player.id] = laneChangeRoute(scene, player, paths[player.id][0], input.changeLaneTo, RUN_OUT);
  }
  // Pressing on behind a scooter in your lane on a straight road = overtaking it through the oncoming lane.
  const behindScooter = vehicleAhead(scene, player)?.kind === "scooter";
  const overtaking = action === "proceed" && scene.layout === "straight" && behindScooter;
  if (overtaking) paths[player.id] = overtakeRoute(scene, player, paths[player.id][0], RUN_OUT);
  const peds = walkingPedestrians(scene, paths[player.id]);
  const speeds: Record<string, number> = Object.fromEntries(Object.keys(peds).map((id) => [id, PED_SPEED]));
  for (const c of scene.cars) if (c.kind === "scooter" && !c.isPlayer) speeds[c.id] = SCOOTER_SPEED;
  // Staying behind a scooter: follow at its pace instead of catching up with it.
  if (behindScooter && !overtaking) speeds[player.id] = SCOOTER_SPEED;
  Object.assign(paths, peds);

  const me = player.id;
  const others = Object.keys(paths).filter((id) => id !== me);
  const length = (id: string) => {
    const car = scene.cars.find((c) => c.id === id);
    return car ? carLength(car) : PED_L;
  };
  const moves = action === "proceed" || action === "changeLane";

  if (animation === "safe") {
    const pedsDone = Math.max(0, ...Object.values(peds).map((p) => lengthOf(p) / PED_SPEED));
    const carsDone = others.some((id) => !peds[id]) ? GAP_OK : 0;
    const starts: Record<string, number> = Object.fromEntries(others.map((id) => [id, 0]));
    starts[me] = moves ? 0 : Math.max(pedsDone, carsDone);
    return withEnd({ paths, starts, end: 0, speeds });
  }

  const near = (id: string) => HIT[animation] + (length(me) + length(id)) / 2 - CAR_L;
  const plan = (delayMe: number, delayOthers: number) =>
    withEnd({
      paths,
      starts: { [me]: delayMe, ...Object.fromEntries(others.map((id) => [id, delayOthers])) },
      end: 0,
      speeds,
    });
  // Neighbours that start that close (side by side, queued) only count once they have been apart:
  // a bus waiting beside you can still run into you when you turn across its lane.
  const firstHit = (p: MotionPlan): MotionPlan | undefined => {
    const apart = new Set<string>();
    for (let t = 0; t <= p.end; t += 1 / 60) {
      const poses = posesAt(p, t);
      for (const id of others) {
        const close = dist(poses[me].pos, poses[id].pos) < near(id);
        if (!close) apart.add(id);
        else if (apart.has(id) && inPicture(poses[me].pos)) return { ...p, end: t, hit: { t, ids: [me, id] } };
      }
    }
  };
  // Waiting actions (brake …) still end up in the way, just a little later.
  const own = moves ? 0 : 0.25;
  for (let d = 0; d <= MAX_DELAY; d += 0.05) {
    const hit = firstHit(plan(own + d, 0)) ?? firstHit(plan(own, d));
    if (hit) return hit;
  }
  return plan(own, 0);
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
