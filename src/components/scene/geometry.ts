// Pure scene geometry for the 400×400 SVG. Driving is on the right. N = top of the picture.
// See the scene conventions in CLAUDE.md / types.ts.
import type { Scene, SceneCar, SceneCourtyard, SceneRoad, SceneStrip, Side, StripKind, VehicleKind } from "../../types.ts";

export const SIZE = 400;
export const C = SIZE / 2;
export const CAR_L = 40;
export const CAR_W = 24;
/** Body size per vehicle kind (length along the direction of travel). */
export const VEHICLE_SIZE: Record<VehicleKind, { length: number; width: number }> = {
  car: { length: CAR_L, width: CAR_W },
  bus: { length: 66, width: 26 },
  scooter: { length: 22, width: 12 },
};
export const carLength = (car: SceneCar) => VEHICLE_SIZE[car.kind ?? "car"].length;
/** Gap between queued vehicles. */
const QUEUE_GAP = 10;
/** Strips beside the roadway: gap from the road edge, and band widths. */
const CURB = 3;
const BAND: Record<"bikePath" | "sidewalk", number> = { bikePath: 20, sidewalk: 22 };
/** Courtyard driveway: width along the road, and how far it reaches out from the road edge. */
export const COURTYARD_W = 34;
export const COURTYARD_DEPTH = 70;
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

/** Inverse of approachPoint: `along` / `across` of a picture point, seen from traffic arriving from `side`. */
export function approachCoords(scene: Scene, side: Side, p: Vec): { along: number; across: number } {
  const d = heading(side);
  const rel = sub(p, CENTER);
  return { along: -dot(rel, d) - junctionEdge(scene, side), across: dot(rel, rightOf(d)) };
}

/** `along` of the middle of the zebra on the approach from a side. */
export const CROSSWALK_MID = CROSSWALK_GAP + CROSSWALK_DEPTH / 2;

/** Key of the pedestrian on the crosswalk at `side` in animation poses. */
export const pedestrianId = (side: Side) => `ped:${side}`;

/** Where the pedestrian on the crosswalk at `side` stands: in front of lane 1. */
export const pedestrianSpot = (scene: Scene, side: Side): Vec =>
  approachPoint(scene, side, CROSSWALK_MID, laneOffset(roadFor(scene, side), 1));

/**
 * Change into lane `lane` (scooters: off their strip into that lane), then carry on along the car's route.
 * On a straight road the move takes 70 px; at a junction it is done by the stop line.
 */
export function laneChangeRoute(scene: Scene, car: SceneCar, start: Vec, lane: number, runOut: number): Vec[] {
  const moved: SceneCar = { ...car, lane, place: undefined, courtyard: undefined };
  const { along } = approachCoords(scene, car.from, start);
  const midAlong = scene.layout === "straight" ? along - 70 : Math.min(along, carLength(car) / 2);
  const mid = approachPoint(scene, car.from, midAlong, carAcross(scene, moved));
  return [start, mid, ...carRoute(scene, moved, mid, runOut).points];
}

/**
 * Overtaking the vehicle ahead: out into lane 1 of the oncoming direction, then straight on.
 * Straight roads only (overtaking in a junction is not drawn).
 */
export function overtakeRoute(scene: Scene, car: SceneCar, start: Vec, runOut: number): Vec[] {
  const road = roadFor(scene, car.from);
  const { along } = approachCoords(scene, car.from, start);
  const out = approachPoint(scene, car.from, along - 50, -laneOffset(road, 1));
  const end = approachPoint(scene, car.from, -SIZE / 2 - runOut, -laneOffset(road, 1));
  return [start, out, end];
}

/** The vehicle waiting right ahead of `car` in its own lane (same stream), if any. */
export function vehicleAhead(scene: Scene, car: SceneCar): SceneCar | undefined {
  const poses = waitingPoses(scene);
  const mine = approachCoords(scene, car.from, poses[car.id].pos).along;
  return scene.cars
    .filter((c) => c.id !== car.id && streamOf(c) === streamOf(car) && (c.lane ?? 1) === (car.lane ?? 1) && !c.place && !c.courtyard)
    .map((c) => ({ c, along: approachCoords(scene, car.from, poses[c.id].pos).along }))
    .filter((x) => x.along < mine)
    .sort((a, b) => b.along - a.along)[0]?.c;
}

/** Where cars wait, measured from the junction edge (behind the crosswalk if there is one). */
export function stopDistance(scene: Scene, side: Side): number {
  return hasCrosswalk(scene, side) ? CROSSWALK_GAP * 2 + CROSSWALK_DEPTH : 4;
}

/** Position of a car waiting at the junction. `queue` = how many cars are ahead of it in the same lane (all plain cars). */
export function carPosition(scene: Scene, car: SceneCar, queue: number): Vec {
  return waitingSpot(scene, car, queue * (CAR_L + QUEUE_GAP));
}

/** Waiting spot when the vehicles ahead in the same stream take up `ahead` px. */
function waitingSpot(scene: Scene, car: SceneCar, ahead: number): Vec {
  const along = stopDistance(scene, car.from) + 4 + carLength(car) / 2 + ahead;
  return approachPoint(scene, car.from, along, carAcross(scene, car));
}

// ---------- Strips, scooter places, courtyards ----------

/** Half the roadway width on the approach from `side`. */
const roadHalf = (scene: Scene, side: Side) => roadWidth(roadFor(scene, side)) / 2;

/** The lane a brtLane / bikeLane strip marks (default: the rightmost lane of that direction). */
export const stripLane = (scene: Scene, strip: SceneStrip) => strip.lane ?? lanesPerDir(roadFor(scene, strip.at));

/**
 * Band of a strip across the road, as offsets to the driver's right of traffic from `strip.at` (from < to).
 * bikePath / sidewalk sit outside the road edge; with both on one side, the bike path is nearer the road.
 */
export function stripBand(scene: Scene, strip: Pick<SceneStrip, "kind" | "at" | "lane">): { from: number; to: number } {
  const road = roadFor(scene, strip.at);
  if (strip.kind === "brtLane" || strip.kind === "bikeLane") {
    const centre = laneOffset(road, strip.lane ?? lanesPerDir(road));
    const lw = laneWidth(road);
    return { from: centre - lw / 2, to: centre + lw / 2 };
  }
  const half = roadHalf(scene, strip.at);
  const hasPath = strip.kind === "sidewalk" && !!scene.strips?.some((s) => s.kind === "bikePath" && s.at === strip.at);
  const from = half + CURB + (hasPath ? BAND.bikePath + CURB : 0);
  return { from, to: from + BAND[strip.kind] };
}

/** How far along a strip runs: the whole road on a straight layout, else the arm from the junction edge out. */
export const stripSpan = (scene: Scene): { from: number; to: number } =>
  scene.layout === "straight" ? { from: -SIZE, to: SIZE } : { from: 0, to: SIZE };

/** Rectangle of a strip in picture coordinates. */
export function stripRect(scene: Scene, strip: SceneStrip): Rect {
  const band = stripBand(scene, strip);
  const span = stripSpan(scene);
  return rectBetween(approachPoint(scene, strip.at, span.from, band.from), approachPoint(scene, strip.at, span.to, band.to));
}

/** Offset to the driver's right of where a vehicle drives: its lane, or the middle of its strip (scooter `place`). */
export function carAcross(scene: Scene, car: SceneCar): number {
  if (car.place) {
    const band = stripBand(scene, { kind: car.place as StripKind, at: car.from });
    return (band.from + band.to) / 2;
  }
  return laneOffset(roadFor(scene, car.from), car.lane ?? 1);
}

export const courtyardOf = (scene: Scene, car: SceneCar): SceneCourtyard | undefined =>
  car.courtyard ? scene.courtyards?.find((c) => c.id === car.courtyard) : undefined;

/** Driveway rectangle: on the right of traffic from `cy.at`, from the road edge outwards. */
export function courtyardRect(scene: Scene, cy: SceneCourtyard): Rect {
  const half = roadHalf(scene, cy.at);
  return rectBetween(
    approachPoint(scene, cy.at, cy.along - COURTYARD_W / 2, half),
    approachPoint(scene, cy.at, cy.along + COURTYARD_W / 2, half + COURTYARD_DEPTH),
  );
}

/** Direction a car in the driveway faces: towards the road (to the driver's left of traffic from `at`). */
const courtyardHeading = (at: Side): Vec => mul(rightOf(heading(at)), -1);

/**
 * Which "stream" a vehicle belongs to: vehicles in one stream queue behind each other and never count as
 * meeting each other. Plain lanes: the approach side (as before); scooter places and courtyards are their own.
 */
export const streamOf = (car: SceneCar): string => (car.courtyard ? `yard:${car.courtyard}` : car.place ? `${car.from}:${car.place}` : car.from);

export type WaitingPose = { pos: Vec; angle: number };

/**
 * Where every vehicle waits, and its heading. Vehicles in the same lane queue up by their own lengths;
 * for plain cars this equals `carPosition(scene, car, queueIndexes(cars)[id])`.
 */
export function waitingPoses(scene: Scene): Record<string, WaitingPose> {
  const ahead: Record<string, number> = {};
  const result: Record<string, WaitingPose> = {};
  for (const car of scene.cars) {
    const cy = courtyardOf(scene, car);
    if (cy) {
      const key = `yard:${cy.id}`;
      const behind = ahead[key] ?? 0;
      const pos = approachPoint(scene, cy.at, cy.along, roadHalf(scene, cy.at) + 6 + carLength(car) / 2 + behind);
      ahead[key] = behind + carLength(car) + QUEUE_GAP;
      result[car.id] = { pos, angle: angleOf(courtyardHeading(cy.at)) };
      continue;
    }
    const key = car.place ? `${car.from}:${car.place}` : `${car.from}-${car.lane ?? 1}`;
    const behind = ahead[key] ?? 0;
    result[car.id] = { pos: waitingSpot(scene, car, behind), angle: angleOf(heading(car.from)) };
    ahead[key] = behind + carLength(car) + QUEUE_GAP;
  }
  return result;
}

const rectBetween = (a: Vec, b: Vec): Rect => ({
  x: Math.min(a.x, b.x),
  y: Math.min(a.y, b.y),
  width: Math.abs(a.x - b.x),
  height: Math.abs(a.y - b.y),
});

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
  const cy = courtyardOf(scene, car);
  if (cy) return courtyardRoute(scene, car, cy, start, runOut);
  const d = heading(car.from);
  const across = carAcross(scene, car);
  const front = add(start, mul(d, carLength(car) / 2));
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

/**
 * Leaving a courtyard: out of the driveway, then a curve into the road.
 * right (or straight) = join the rightmost lane, same way as traffic from `cy.at`;
 * left = cross to lane 1 of the opposite direction.
 */
function courtyardRoute(scene: Scene, car: SceneCar, cy: SceneCourtyard, start: Vec, runOut: number): Route {
  const road = roadFor(scene, cy.at);
  const half = roadHalf(scene, cy.at);
  const f = courtyardHeading(cy.at);
  const front = add(start, mul(f, carLength(car) / 2));
  const left = car.turn === "left";
  // In approach coordinates of `cy.at`: along grows away from the junction, across grows to the right.
  const targetAcross = left ? -laneOffset(road, 1) : laneOffset(road, lanesPerDir(road));
  const r = half - targetAcross;
  const exitAlong = left ? cy.along + r : cy.along - r;
  const entry = approachPoint(scene, cy.at, cy.along, half);
  const control = approachPoint(scene, cy.at, cy.along, targetAcross);
  const exit = approachPoint(scene, cy.at, exitAlong, targetAcross);
  const endAlong = left ? exitAlong + runOut + 20 : exitAlong - runOut - 20;
  const end = approachPoint(scene, cy.at, endAlong, targetAcross);
  const curve: Vec[] = [];
  for (let i = 1; i < 12; i++) {
    const u = i / 12;
    curve.push(add(add(mul(entry, (1 - u) ** 2), mul(control, 2 * u * (1 - u))), mul(exit, u * u)));
  }
  const fmt = (p: Vec) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  const endHeading = left ? mul(heading(cy.at), -1) : heading(cy.at);
  return {
    path: `M ${fmt(front)} L ${fmt(entry)} Q ${fmt(control)} ${fmt(exit)} L ${fmt(end)}`,
    end,
    endHeading,
    points: [front, entry, ...curve, exit, end],
  };
}
