// Layer 1 — the constructor's scene model: pure, versioned data. No React, no drawing.
// Conventions (see CLAUDE.md, "Constructor"):
// - Driving is on the right. N = top of the picture. Approach = the side a vehicle comes FROM.
// - `layout.lanes[side]` = number of INCOMING lanes on that approach (the car's own direction), default 1.
//   Lane 1 = leftmost (next to the centre line), as in lessons.
// - T junction: rotation 0 = the north side is closed (stem goes south), like the lessons' default `closed: "N"`;
//   every +90° turns it clockwise (90 → E closed, 180 → S closed, 270 → W closed). Rotation does nothing on a cross.
import type { L10n } from "../../types.ts";

export const SCENE_VERSION = 1 as const;

export type Approach = "N" | "S" | "W" | "E";
export type Maneuver = "straight" | "left" | "right" | "uturn";
export type SignKind = "main" | "yield" | "stop";
export type LightState = "red" | "yellow" | "green";

export type Control =
  | { kind: "none" }
  | { kind: "sign"; sign: SignKind; mainDirection?: Approach[] } // plate «направление главной дороги»
  | { kind: "light"; state: LightState; arrow?: "left" | "right" };

export type Participant =
  | { id: string; kind: "car"; from: Approach; lane: number; maneuver: Maneuver; isMe?: boolean; label: string }
  | { id: string; kind: "emergency"; from: Approach; lane: number; maneuver: Maneuver; siren: boolean; label: string }
  | { id: string; kind: "pedestrian"; crosswalk: Approach; direction: "cw" | "ccw" }
  // Drawn through the shared vehicle registry (components/scene/elements). No solver rule yet:
  // validate() reports a scene with them as unsupported, so the solver never guesses.
  | { id: string; kind: "bus"; from: Approach; lane: number; maneuver: Maneuver; label: string }
  | { id: string; kind: "scooter"; from: Approach; lane: number; maneuver: Maneuver; isMe?: boolean; label: string };
// later: tram — add a union member + registry entry + rule, nothing else changes

export type ApproachConfig = { control: Control; crosswalk?: boolean };

export type ConstructorScene = {
  version: typeof SCENE_VERSION;
  layout: { type: "cross" | "T"; rotation: 0 | 90 | 180 | 270; lanes: Partial<Record<Approach, number>> };
  approaches: Partial<Record<Approach, ApproachConfig>>;
  participants: Participant[];
};

/** Vehicles the solver handles. */
export type Vehicle = Extract<Participant, { kind: "car" | "emergency" }>;
/** Anything that drives along a lane (drawn and animated the same way). */
export type Driving = Extract<Participant, { kind: "car" | "emergency" | "bus" | "scooter" }>;
export type Pedestrian = Extract<Participant, { kind: "pedestrian" }>;
export type Unsupported = Extract<Participant, { kind: "bus" | "scooter" }>;

// ---------- Directions ----------

/** Clockwise, starting at the top. */
export const APPROACHES: Approach[] = ["N", "E", "S", "W"];

const turn = (a: Approach, quarters: number): Approach => APPROACHES[(APPROACHES.indexOf(a) + quarters + 4) % 4];

export const opposite = (a: Approach): Approach => turn(a, 2);
/** The approach on the driver's right, for a vehicle coming from `a` (from S, heading north → E). */
export const rightOf = (a: Approach): Approach => turn(a, -1);
/** The approach on the driver's left (from S → W). */
export const leftOf = (a: Approach): Approach => turn(a, 1);

/** The side a vehicle leaves through. */
export function exitOf(from: Approach, maneuver: Maneuver): Approach {
  switch (maneuver) {
    case "straight":
      return opposite(from);
    case "right":
      return rightOf(from);
    case "left":
      return leftOf(from);
    case "uturn":
      return from;
  }
}

export const isAdjacent = (a: Approach, b: Approach) => a !== b && b !== opposite(a);

// ---------- Layout ----------

/** The side with no road (T junctions only). */
export function closedSide(layout: ConstructorScene["layout"]): Approach | undefined {
  return layout.type === "T" ? turn("N", layout.rotation / 90) : undefined;
}

export function presentApproaches(layout: ConstructorScene["layout"]): Approach[] {
  const closed = closedSide(layout);
  return APPROACHES.filter((a) => a !== closed);
}

export const lanesAt = (layout: ConstructorScene["layout"], a: Approach): number => layout.lanes[a] ?? 1;

export const controlAt = (scene: ConstructorScene, a: Approach): Control => scene.approaches[a]?.control ?? { kind: "none" };

export const hasCrosswalk = (scene: ConstructorScene, a: Approach): boolean => !!scene.approaches[a]?.crosswalk;

/** True when any present approach has a traffic light. */
export const hasLights = (scene: ConstructorScene): boolean =>
  presentApproaches(scene.layout).some((a) => controlAt(scene, a).kind === "light");

// ---------- Participants ----------

export const isVehicle = (p: Participant): p is Vehicle => p.kind === "car" || p.kind === "emergency";
export const isDriving = (p: Participant): p is Driving => p.kind !== "pedestrian";
export const isUnsupported = (p: Participant): p is Unsupported => p.kind === "bus" || p.kind === "scooter";
export const isPedestrian = (p: Participant): p is Pedestrian => p.kind === "pedestrian";
export const vehicles = (scene: ConstructorScene): Vehicle[] => scene.participants.filter(isVehicle);
export const pedestrians = (scene: ConstructorScene): Pedestrian[] => scene.participants.filter(isPedestrian);
export const hasSiren = (p: Participant): boolean => p.kind === "emergency" && p.siren;

/** Name shown in reasons and messages: the vehicle's letter, or «Пешеход». */
export function nameOf(p: Participant): L10n {
  if (isDriving(p)) return { ru: p.label, kz: p.label };
  return { ru: "Пешеход", kz: "Жаяу жүргінші" };
}

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

/** The first free letter for a new vehicle. */
export function nextLabel(scene: ConstructorScene): string {
  const used = new Set(scene.participants.filter(isDriving).map((v) => v.label));
  return LETTERS.find((l) => !used.has(l)) ?? `V${scene.participants.length + 1}`;
}

export function emptyScene(): ConstructorScene {
  return { version: SCENE_VERSION, layout: { type: "cross", rotation: 0, lanes: {} }, approaches: {}, participants: [] };
}

/**
 * The same scene without default values (lanes of 1, empty approaches, `isMe: false`, `crosswalk: false`),
 * so two scenes that mean the same thing compare equal.
 */
export function canonical(scene: ConstructorScene): ConstructorScene {
  const lanes: Partial<Record<Approach, number>> = {};
  const approaches: Partial<Record<Approach, ApproachConfig>> = {};
  for (const a of APPROACHES) {
    const n = scene.layout.lanes[a];
    if (n !== undefined && n !== 1) lanes[a] = n;
    const cfg = scene.approaches[a];
    if (!cfg) continue;
    const control = canonicalControl(cfg.control);
    if (control.kind === "none" && !cfg.crosswalk) continue;
    approaches[a] = cfg.crosswalk ? { control, crosswalk: true } : { control };
  }
  const participants = scene.participants.map((p): Participant => {
    if (p.kind === "car") {
      const { isMe, ...rest } = p;
      return isMe ? { ...rest, isMe: true } : rest;
    }
    if (p.kind === "scooter") {
      const { isMe, ...rest } = p;
      return isMe ? { ...rest, isMe: true } : rest;
    }
    return { ...p };
  });
  return { version: SCENE_VERSION, layout: { type: scene.layout.type, rotation: scene.layout.rotation, lanes }, approaches, participants };
}

function canonicalControl(c: Control): Control {
  if (c.kind === "sign") return c.mainDirection ? { kind: "sign", sign: c.sign, mainDirection: [...c.mainDirection] } : { kind: "sign", sign: c.sign };
  if (c.kind === "light") return c.arrow ? { kind: "light", state: c.state, arrow: c.arrow } : { kind: "light", state: c.state };
  return { kind: "none" };
}

// ---------- Priority classes from signs ----------

export type SignClasses =
  | { kind: "none" } // no signs on any present approach
  | { kind: "ok"; main: Approach[]; secondary: Approach[] }
  | { kind: "problem"; code: "allMain" | "noMain" | "badMainDirection" | "signConflict"; approaches: Approach[] };

/**
 * Which approaches are on the main road, from the signs (lights are not looked at here).
 * - A «Главная» sign at X puts X and the road straight across on the main road, or the two approaches
 *   of its plate «направление главной дороги» (`mainDirection`) when it has one (bending main road).
 * - Every main sign must describe the same main road.
 * - An approach with no sign is secondary when a main sign exists, otherwise it is on the main road
 *   (only «Уступите» / «Стоп» signs were placed).
 */
export function signClasses(scene: ConstructorScene): SignClasses {
  const present = presentApproaches(scene.layout);
  const signs = present.flatMap((a) => {
    const c = controlAt(scene, a);
    return c.kind === "sign" ? [{ at: a, control: c }] : [];
  });
  if (signs.length === 0) return { kind: "none" };

  const mainSigns = signs.filter((s) => s.control.sign === "main");
  if (mainSigns.length === present.length) return { kind: "problem", code: "allMain", approaches: present };
  if (mainSigns.length > 0) {
    let mainRoad: Approach[] | undefined;
    for (const s of mainSigns) {
      const dir = s.control.mainDirection;
      if (dir && (dir.length !== 2 || dir[0] === dir[1] || !dir.includes(s.at) || !dir.every((d) => present.includes(d)))) {
        return { kind: "problem", code: "badMainDirection", approaches: [s.at] };
      }
      const road = (dir ?? [s.at, opposite(s.at)]).filter((d) => present.includes(d));
      if (mainRoad && !sameSet(mainRoad, road)) {
        return { kind: "problem", code: "badMainDirection", approaches: mainSigns.map((m) => m.at) };
      }
      mainRoad = road;
    }
    const main = present.filter((a) => mainRoad!.includes(a));
    const secondary = present.filter((a) => !main.includes(a));
    const contradicting = signs.filter((s) => s.control.sign !== "main" && main.includes(s.at)).map((s) => s.at);
    if (contradicting.length > 0) return { kind: "problem", code: "signConflict", approaches: contradicting };
    if (secondary.length === 0) return { kind: "problem", code: "allMain", approaches: present };
    return { kind: "ok", main, secondary };
  }

  const secondary = signs.map((s) => s.at);
  const main = present.filter((a) => !secondary.includes(a));
  if (main.length === 0) return { kind: "problem", code: "noMain", approaches: present };
  return { kind: "ok", main, secondary };
}

const sameSet = (a: Approach[], b: Approach[]) => a.length === b.length && a.every((x) => b.includes(x));
