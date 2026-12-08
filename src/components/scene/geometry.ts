// Pure scene geometry for the 400×400 SVG. Driving is on the right. N = top of the picture.
// See the scene conventions in CLAUDE.md / types.ts.
import type { Scene, SceneCar, SceneRoad, Side } from "../../types.ts";

export const SIZE = 400;
export const C = SIZE / 2;
export const CAR_L = 40;
export const CAR_W = 24;
/** Crosswalk: gap from the junction edge, and depth of the zebra band. */
export const CROSSWALK_GAP = 4;
export const CROSSWALK_DEPTH = 12;

export type Vec = { x: number; y: number };

const add = (a: Vec, b: Vec): Vec => ({ x: a.x + b.x, y: a.y + b.y });
const sub = (a: Vec, b: Vec): Vec => ({ x: a.x - b.x, y: a.y - b.y });
const mul = (a: Vec, k: number): Vec => ({ x: a.x * k, y: a.y * k });
const dot = (a: Vec, b: Vec) => a.x * b.x + a.y * b.y;
const CENTER: Vec = { x: C, y: C };

/** Direction of travel for a car arriving from `side`. */
const HEADING: Record<Side, Vec> = {
  S: { x: 0, y: -1 },
  N: { x: 0, y: 1 },
  W: { x: 1, y: 0 },
  E: { x: -1, y: 0 },
};
export const heading = (from: Side): Vec => HEADING[from];

/** The vector pointing to the driver's right. */
export const rightOf = (d: Vec): Vec => ({ x: -d.y, y: d.x });

/** Rotation in degrees for a shape drawn pointing north. */
export const angleOf = (d: Vec): number => (Math.atan2(d.x, -d.y) * 180) / Math.PI;

/** The side a car leaves through when travelling in direction `d`. */
export function exitSide(d: Vec): Side {
  if (d.y < 0) return "N";
  if (d.y > 0) return "S";
  return d.x > 0 ? "E" : "W";
}

/** The side with no road: only T junctions have one (default N, the stem goes S). */
export const closedSide = (scene: Scene): Side | undefined => (scene.layout === "T" ? (scene.closed ?? "N") : undefined);

/** Sides of the picture that have a road leading into it. */
export function approaches(scene: Scene): Side[] {
  const ns = scene.roads.some((r) => r.dir === "NS");
  const ew = scene.roads.some((r) => r.dir === "EW");
  const closed = closedSide(scene);
  const sides: Side[] = [];
  if (ns) sides.push("N", "S");
  if (ew) sides.push("E", "W");
  return sides.filter((s) => s !== closed);
}

export function roadFor(scene: Scene, side: Side): SceneRoad | undefined {
  const dir = side === "N" || side === "S" ? "NS" : "EW";
  return scene.roads.find((r) => r.dir === dir);
}

/** Two-lane roads are drawn 120 wide (like the design); wider roads get 36 per lane. */
export const roadWidth = (road?: SceneRoad) => (!road ? 0 : road.lanes <= 2 ? 120 : road.lanes * 36);
export const laneWidth = (road?: SceneRoad) => (road ? roadWidth(road) / road.lanes : 0);
export const lanesPerDir = (road?: SceneRoad) => (road ? Math.max(1, Math.floor(road.lanes / 2)) : 1);

/** Centre offset of lane `k` (1 = next to the centre line) on `road`. */
export const laneOffset = (road: SceneRoad | undefined, k: number) => (k - 0.5) * laneWidth(road);

/** Distance from the centre to the edge of the junction, for traffic arriving from `side`. */
export function junctionEdge(scene: Scene, side: Side): number {
  if (scene.layout === "straight") return 0;
  const crossing = side === "N" || side === "S" ? roadFor(scene, "E") : roadFor(scene, "N");
  return roadWidth(crossing) / 2;
}

const hasCrosswalk = (scene: Scene, side: Side) => !!scene.crosswalks?.some((c) => c.at === side);

/** Point `along` units before the junction (positive = towards `side`), `across` units to the driver's right. */
export function approachPoint(scene: Scene, side: Side, along: number, across: number): Vec {
  const d = heading(side);
  return add(add(CENTER, mul(d, -(junctionEdge(scene, side) + along))), mul(rightOf(d), across));
}

/** Where cars wait, measured from the junction edge (behind the crosswalk if there is one). */
export function stopDistance(scene: Scene, side: Side): number {
  return hasCrosswalk(scene, side) ? CROSSWALK_GAP * 2 + CROSSWALK_DEPTH : 4;
}

/** Position of a car waiting at the junction. `queue` = how many cars are ahead of it in the same lane. */
export function carPosition(scene: Scene, car: SceneCar, queue: number): Vec {
  const along = stopDistance(scene, car.from) + 4 + CAR_L / 2 + queue * (CAR_L + 10);
  return approachPoint(scene, car.from, along, laneOffset(roadFor(scene, car.from), car.lane ?? 1));
}

export type Rect = { x: number; y: number; width: number; height: number };

/**
 * Clickable area for lane `k` (1 = leftmost) in the direction of `car`: the stretch of road ahead of
 * the car, out to the edge of the picture. Used by "lane" scenarios.
 */
export function laneStrip(scene: Scene, car: SceneCar, k: number): Rect {
  const road = roadFor(scene, car.from);
  const lw = laneWidth(road);
  const centre = laneOffset(road, k);
  const near = stopDistance(scene, car.from) + 4 - 8; // just in front of the car's bumper
  const a = approachPoint(scene, car.from, near, centre - lw / 2 + 2);
  const b = approachPoint(scene, car.from, -SIZE, centre + lw / 2 - 2);
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    width: Math.abs(a.x - b.x),
    height: Math.abs(a.y - b.y),
  };
}

/** Number of cars ahead of each car in its own lane, in the order they appear in the data. */
export function queueIndexes(cars: SceneCar[]): Record<string, number> {
  const seen: Record<string, number> = {};
  const result: Record<string, number> = {};
  for (const car of cars) {
    const key = `${car.from}-${car.lane ?? 1}`;
    result[car.id] = seen[key] ?? 0;
    seen[key] = result[car.id] + 1;
  }
  return result;
}

export type Route = {
  /** SVG path from the car's front bumper through the junction. */
  path: string;
  /** Where the route ends, and the direction of travel there. */
  end: Vec;
  endHeading: Vec;
  /** The same path as a polyline (the curve sampled), for animating a car along it. */
  points: Vec[];
};

/**
 * The path a car will take. `runOut` is how far past the junction it continues:
 * short for the drawn route, long (off-screen) for animations.
 */
export function carRoute(scene: Scene, car: SceneCar, start: Vec, runOut = 40): Route {
  const d = heading(car.from);
  const across = laneOffset(roadFor(scene, car.from), car.lane ?? 1);
  const front = add(start, mul(d, CAR_L / 2));
  const fmt = (p: Vec) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`;

  if (scene.layout === "straight" || car.turn === "straight") {
    const farEdge = scene.layout === "straight" ? 0 : junctionEdge(scene, car.from);
    const end = add(add(CENTER, mul(d, farEdge + runOut + 10)), mul(rightOf(d), across));
    return { path: `M ${fmt(front)} L ${fmt(end)}`, end, endHeading: d, points: [front, end] };
  }

  const d2 = car.turn === "right" ? rightOf(d) : mul(rightOf(d), -1);
  const out = exitSide(d2);
  const exitRoad = roadFor(scene, out);
  const k2 = car.turn === "right" ? lanesPerDir(exitRoad) : 1;

  const entry = approachPoint(scene, car.from, 0, across);
  const exit = add(add(CENTER, mul(d2, junctionEdge(scene, out))), mul(rightOf(d2), laneOffset(exitRoad, k2)));
  const control = add(entry, mul(d, dot(sub(exit, entry), d)));
  const end = add(exit, mul(d2, runOut));
  const curve: Vec[] = [];
  for (let i = 1; i < 12; i++) {
    const u = i / 12;
    curve.push(add(add(mul(entry, (1 - u) ** 2), mul(control, 2 * u * (1 - u))), mul(exit, u * u)));
  }

  return {
    path: `M ${fmt(front)} L ${fmt(entry)} Q ${fmt(control)} ${fmt(exit)} L ${fmt(end)}`,
    end,
    endHeading: d2,
    points: [front, entry, ...curve, exit, end],
  };
}
