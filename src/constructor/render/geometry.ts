// Pure geometry for the constructor canvas (design tpl-builder: 560 × 440 SVG, N = top, driving on the right).
// Everything is derived from the scene model; nothing here touches React.
//
// Roads: the NS road's west half carries traffic coming FROM N (southbound), its east half traffic from S.
// The EW road's north half carries traffic from E (westbound), its south half traffic from W.
// A half's width depends on its lane count: 1 lane = 80 (as in the design), 2 = 104, 3+ = 44 per lane.
import {
  closedSide,
  exitOf,
  lanesAt,
  leftOf,
  presentApproaches,
  type Approach,
  type ConstructorScene,
  type Driving,
  type Pedestrian,
} from "../model/scene.ts";
import { VEHICLE_SIZE } from "../../components/scene/geometry.ts";

export const W = 560;
export const H = 440;
export const CX = W / 2;
export const CY = H / 2;
/** Car body from the design: 36 × 52. */
export const CAR_W = 36;
export const CAR_L = 52;
/** Crosswalk band, measured from the junction edge outwards. */
export const CROSSWALK_FROM = 6;
export const CROSSWALK_DEPTH = 16;

export type Vec = { x: number; y: number };
export const add = (a: Vec, b: Vec): Vec => ({ x: a.x + b.x, y: a.y + b.y });
export const mul = (a: Vec, k: number): Vec => ({ x: a.x * k, y: a.y * k });
const CENTER: Vec = { x: CX, y: CY };

/** Direction of travel for a vehicle arriving from `side`. */
const HEADING: Record<Approach, Vec> = { S: { x: 0, y: -1 }, N: { x: 0, y: 1 }, W: { x: 1, y: 0 }, E: { x: -1, y: 0 } };
export const heading = (from: Approach): Vec => HEADING[from];
/** The vector to the driver's right. */
export const rightVec = (d: Vec): Vec => ({ x: -d.y, y: d.x });
/** Rotation in degrees for a shape drawn pointing north. */
export const angleOf = (d: Vec): number => (Math.atan2(d.x, -d.y) * 180) / Math.PI;

export const laneWidth = (lanes: number) => (lanes <= 1 ? 80 : lanes === 2 ? 52 : 44);
export const halfWidth = (lanes: number) => Math.max(1, lanes) * laneWidth(lanes);

export type CanvasGeometry = {
  scene: ConstructorScene;
  present: Approach[];
  closed?: Approach;
  /** Incoming lanes on each side (traffic arriving from it). */
  inLanes: Record<Approach, number>;
  /** Outgoing lanes on each side (traffic leaving through it) = the opposite side's incoming lanes. */
  outLanes: Record<Approach, number>;
  /** Width of the half carrying traffic from / to each side. */
  inHalf: Record<Approach, number>;
  outHalf: Record<Approach, number>;
  /** Distance from the centre to the junction edge, for traffic arriving from each side. */
  edge: Record<Approach, number>;
  /** Junction box. */
  box: { x0: number; x1: number; y0: number; y1: number };
};

export function geometryOf(scene: ConstructorScene): CanvasGeometry {
  const present = presentApproaches(scene.layout);
  const closed = closedSide(scene.layout);
  const lanes = (a: Approach) => lanesAt(scene.layout, a);
  const opp: Record<Approach, Approach> = { N: "S", S: "N", E: "W", W: "E" };
  const inLanes = { N: lanes("N"), S: lanes("S"), E: lanes("E"), W: lanes("W") };
  // A closed side has no traffic of its own: its half of the road mirrors the opposite side.
  if (closed) inLanes[closed] = inLanes[opp[closed]];
  const outLanes = { N: inLanes.S, S: inLanes.N, E: inLanes.W, W: inLanes.E };
  const inHalf = { N: halfWidth(inLanes.N), S: halfWidth(inLanes.S), E: halfWidth(inLanes.E), W: halfWidth(inLanes.W) };
  const outHalf = { N: inHalf.S, S: inHalf.N, E: inHalf.W, W: inHalf.E };
  // NS road: west half = from N, east half = from S. EW road: north half = from E, south half = from W.
  const box = { x0: CX - inHalf.N, x1: CX + inHalf.S, y0: CY - inHalf.E, y1: CY + inHalf.W };
  const edge = { N: CY - box.y0, S: box.y1 - CY, W: CX - box.x0, E: box.x1 - CX };
  return { scene, present, closed, inLanes, outLanes, inHalf, outHalf, edge, box };
}

/** A point `along` units out from the junction edge on `side` (positive = away from the centre), `across` units to the driver's right. */
export function sidePoint(g: CanvasGeometry, side: Approach, along: number, across: number): Vec {
  const d = heading(side);
  return add(add(CENTER, mul(d, -(g.edge[side] + along))), mul(rightVec(d), across));
}

/** How far the picture extends past the junction edge on `side`. */
export function armLength(g: CanvasGeometry, side: Approach): number {
  return (side === "N" || side === "S" ? CY : CX) - g.edge[side];
}

/** Centre offset of incoming lane `k` (1 = next to the centre line) on `side`. */
export const inLaneOffset = (g: CanvasGeometry, side: Approach, k: number) => (k - 0.5) * laneWidth(g.inLanes[side]);
/** Centre offset (to the left of incoming traffic) of outgoing lane `k` on `side` (1 = next to the centre line). */
export const outLaneOffset = (g: CanvasGeometry, side: Approach, k: number) => -(k - 0.5) * laneWidth(g.outLanes[side]);

const hasCrosswalk = (g: CanvasGeometry, side: Approach) => !!g.scene.approaches[side]?.crosswalk;

/** Where the stop line is, measured from the junction edge (behind the crosswalk if there is one). */
export const stopLine = (g: CanvasGeometry, side: Approach) => (hasCrosswalk(g, side) ? CROSSWALK_FROM + CROSSWALK_DEPTH + 6 : 6);

/** Centre of a waiting vehicle. */
export function vehiclePosition(g: CanvasGeometry, v: Driving): Vec {
  return sidePoint(g, v.from, stopLine(g, v.from) + 6 + drivingLength(v) / 2, inLaneOffset(g, v.from, v.lane));
}

/** Bus and scooter use the shared bodies (components/scene/elements), scaled from lesson size to constructor size. */
export const SHARED_BODY_SCALE = CAR_L / VEHICLE_SIZE.car.length;
export const drivingLength = (v: Driving) =>
  v.kind === "bus" || v.kind === "scooter" ? VEHICLE_SIZE[v.kind].length * SHARED_BODY_SCALE : CAR_L;

export const vehicleAngle = (v: Driving) => angleOf(heading(v.from));

/** Quadratic Bézier sampled into points (without the start point). */
function bezier(a: Vec, c: Vec, b: Vec, n = 12): Vec[] {
  const pts: Vec[] = [];
  for (let i = 1; i <= n; i++) {
    const u = i / n;
    pts.push(add(add(mul(a, (1 - u) ** 2), mul(c, 2 * u * (1 - u))), mul(b, u * u)));
  }
  return pts;
}

/**
 * The vehicle's path as a polyline, starting at its waiting position. `runOut` = how far it goes past the
 * junction edge: short for the drawn manoeuvre arrow, long (off the picture) for animation.
 */
export function vehiclePath(g: CanvasGeometry, v: Driving, runOut = 50): Vec[] {
  const start = vehiclePosition(g, v);
  const across = inLaneOffset(g, v.from, v.lane);
  const entry = sidePoint(g, v.from, 0, across);
  const d = heading(v.from);

  if (v.maneuver === "straight") {
    const out = exitOf(v.from, "straight");
    // Keep the same lane number on the far side when it exists.
    const k = Math.min(v.lane, g.outLanes[out]);
    const exit = sidePoint(g, out, 0, outLaneOffset(g, out, k));
    return [start, entry, exit, sidePoint(g, out, runOut, outLaneOffset(g, out, k))];
  }

  if (v.maneuver === "uturn") {
    // A half circle inside the junction, from the incoming lane to the outgoing lane 1 of the same side.
    const back = outLaneOffset(g, v.from, 1);
    const depth = Math.min(g.edge[v.from], 50);
    const a = sidePoint(g, v.from, -depth, across);
    const b = sidePoint(g, v.from, -depth, back);
    const mid = mul(add(a, b), 0.5);
    const r = (across - back) / 2;
    const right = rightVec(d);
    const arc: Vec[] = [];
    for (let i = 1; i < 12; i++) {
      const t = (Math.PI * i) / 12;
      arc.push(add(add(mid, mul(right, r * Math.cos(t))), mul(d, r * Math.sin(t))));
    }
    return [start, entry, a, ...arc, b, sidePoint(g, v.from, 0, back), sidePoint(g, v.from, runOut, back)];
  }

  const out = v.maneuver === "left" ? leftOf(v.from) : exitOf(v.from, "right");
  const k = v.maneuver === "left" ? 1 : g.outLanes[out];
  const exit = sidePoint(g, out, 0, outLaneOffset(g, out, k));
  // Control point: straight ahead from the entry, level with the exit.
  const control = d.x === 0 ? { x: entry.x, y: exit.y } : { x: exit.x, y: entry.y };
  return [start, entry, ...bezier(entry, control, exit), sidePoint(g, out, runOut, outLaneOffset(g, out, k))];
}

/** A pedestrian crosses the arm `crosswalk` in the middle of the zebra; cw walks towards the incoming traffic's right. */
export function pedestrianPath(g: CanvasGeometry, p: Pedestrian): Vec[] {
  const along = CROSSWALK_FROM + CROSSWALK_DEPTH / 2;
  const near = sidePoint(g, p.crosswalk, along, -(g.outHalf[p.crosswalk] + 14));
  const far = sidePoint(g, p.crosswalk, along, g.inHalf[p.crosswalk] + 14);
  return p.direction === "cw" ? [near, far] : [far, near];
}

/** Where a pedestrian stands before crossing: on the zebra, one third of the way across. */
export function pedestrianPosition(g: CanvasGeometry, p: Pedestrian): Vec {
  const [a, b] = pedestrianPath(g, p);
  const f = 0.3;
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
}

export const toPathD = (pts: Vec[]) => pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
