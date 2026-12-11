// Which pairs of participants get in each other's way. Topology only, no pixel geometry.
//
// The edge of the junction is 8 points, clockwise (right-hand traffic):
//   N_in 0 · N_out 1 · E_in 2 · E_out 3 · S_in 4 · S_out 5 · W_in 6 · W_out 7
// A vehicle's movement is a chord from its approach's "in" point to its exit's "out" point.
// - Cross: the two chords' endpoints interleave around the ring.
// - Merge: both go to the same exit.
// - U-turn: treated like a left turn (its chord and its merge at the left exit) plus a merge at its own side.
//   This is on the safe side: a U-turn yields to everything a left turn yields to.
// - Same approach: never a conflict (validate() rejects manoeuvres from the wrong lane).
// - Pedestrian on arm X: conflicts with every vehicle that comes from X or leaves through X.
import {
  APPROACHES,
  exitOf,
  isPedestrian,
  isVehicle,
  leftOf,
  type Approach,
  type Participant,
  type Vehicle,
} from "../model/scene.ts";

const inPoint = (a: Approach) => 2 * APPROACHES.indexOf(a);
const outPoint = (a: Approach) => 2 * APPROACHES.indexOf(a) + 1;

type Chord = [number, number];

function chordOf(v: Vehicle): Chord {
  const exit = v.maneuver === "uturn" ? leftOf(v.from) : exitOf(v.from, v.maneuver);
  return [inPoint(v.from), outPoint(exit)];
}

/** Exits a vehicle merges into (a U-turn passes the left-turn exit and ends at its own side). */
function exitsOf(v: Vehicle): Approach[] {
  return v.maneuver === "uturn" ? [leftOf(v.from), v.from] : [exitOf(v.from, v.maneuver)];
}

/** Strict interleaving; chords that share an endpoint don't cross (that case is a merge or a split). */
export function chordsCross([p, q]: Chord, [r, s]: Chord): boolean {
  if (p === r || p === s || q === r || q === s) return false;
  const lo = Math.min(p, q);
  const hi = Math.max(p, q);
  const inside = (x: number) => lo < x && x < hi;
  return inside(r) !== inside(s);
}

export function vehiclesConflict(a: Vehicle, b: Vehicle): boolean {
  if (a.from === b.from) return false;
  const exitsB = exitsOf(b);
  if (exitsOf(a).some((e) => exitsB.includes(e))) return true;
  return chordsCross(chordOf(a), chordOf(b));
}

export function conflicts(a: Participant, b: Participant): boolean {
  if (isVehicle(a) && isVehicle(b)) return vehiclesConflict(a, b);
  const ped = isPedestrian(a) ? a : isPedestrian(b) ? b : undefined;
  const veh = isVehicle(a) ? a : isVehicle(b) ? b : undefined;
  if (!ped || !veh) return false; // two pedestrians never block each other
  return veh.from === ped.crosswalk || exitsOf(veh).includes(ped.crosswalk);
}
