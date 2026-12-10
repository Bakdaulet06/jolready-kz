// Pure scene edits for the editor. Every function returns a NEW scene (or the same object when nothing changed,
// so the history doesn't fill up with no-ops). No React here.
import {
  closedSide,
  controlAt,
  isDriving,
  isVehicle,
  lanesAt,
  nextLabel,
  opposite,
  presentApproaches,
  type Approach,
  type ConstructorScene,
  type Control,
  type LightState,
  type Maneuver,
  type Participant,
  type Vehicle,
} from "../model/scene.ts";
import { REGISTRY } from "../render/registry.ts";

/** What the palette can add. "me" = a car marked «Это я». */
export type AddKind = "car" | "me" | "emergency" | "pedestrian";

export const MAX_LANES = 3;
/** Order in which the palette fills approaches when no side is given (design: N, S, W, E). */
const FILL_ORDER: Approach[] = ["S", "W", "E", "N"];

const withParticipants = (scene: ConstructorScene, participants: Participant[]): ConstructorScene => ({ ...scene, participants });

function uniqueId(scene: ConstructorScene, base: string): string {
  const ids = new Set(scene.participants.map((p) => p.id));
  if (!ids.has(base)) return base;
  for (let i = 2; ; i++) if (!ids.has(`${base}-${i}`)) return `${base}-${i}`;
}

const vehiclesAt = (scene: ConstructorScene, side: Approach) => scene.participants.filter((p): p is Vehicle => isVehicle(p) && p.from === side);

/** The first lane on `side` with no vehicle in it, or undefined when the approach is full. */
export function freeLane(scene: ConstructorScene, side: Approach, except?: string): number | undefined {
  const used = new Set(vehiclesAt(scene, side).filter((v) => v.id !== except).map((v) => v.lane));
  for (let k = 1; k <= lanesAt(scene.layout, side); k++) if (!used.has(k)) return k;
  return undefined;
}

/** Where a palette click puts a new participant when no approach is chosen. */
export function defaultSide(scene: ConstructorScene, kind: AddKind): Approach | undefined {
  const present = presentApproaches(scene.layout);
  const order = FILL_ORDER.filter((a) => present.includes(a));
  if (kind === "pedestrian") return order.find((a) => scene.approaches[a]?.crosswalk) ?? order[0];
  return order.find((a) => vehiclesAt(scene, a).length === 0) ?? order.find((a) => freeLane(scene, a) !== undefined);
}

export type AddResult = { scene: ConstructorScene; select?: string };

/**
 * Adds a participant at `side`. A full approach adds nothing and selects the vehicle already there (design: tapping
 * «+» on an occupied approach selects its car). A pedestrian turns the crosswalk on if it isn't there yet.
 */
export function addParticipant(scene: ConstructorScene, kind: AddKind, side: Approach): AddResult {
  if (!presentApproaches(scene.layout).includes(side)) return { scene };

  if (kind === "pedestrian") {
    const id = uniqueId(scene, `P-${side}`);
    const withCrosswalk = setCrosswalk(scene, side, true);
    return { scene: withParticipants(withCrosswalk, [...withCrosswalk.participants, REGISTRY.pedestrian.defaults(id, side)]), select: id };
  }

  const lane = freeLane(scene, side);
  if (lane === undefined) return { scene, select: vehiclesAt(scene, side)[0]?.id };
  const label = nextLabel(scene);
  const id = uniqueId(scene, label);
  const base = kind === "emergency" ? REGISTRY.emergency.defaults(id, side) : REGISTRY.car.defaults(id, side);
  const vehicle: Vehicle = { ...base, label, lane };
  let participants = [...scene.participants, vehicle];
  if (kind === "me") participants = participants.map((p) => (p.kind === "car" ? (p.id === id ? { ...p, isMe: true } : withoutMe(p)) : p));
  return { scene: withParticipants(scene, participants), select: id };
}

function withoutMe<P extends Participant>(p: P): P {
  if (p.kind !== "car" || !p.isMe) return p;
  const { isMe: _drop, ...rest } = p;
  void _drop;
  return rest as P;
}

export type VehiclePatch = Partial<{ label: string; from: Approach; lane: number; maneuver: Maneuver; isMe: boolean; siren: boolean }>;
export type PedestrianPatch = Partial<{ crosswalk: Approach; direction: "cw" | "ccw" }>;

/** Lane a manoeuvre needs on a multi-lane approach: left / U-turn from lane 1, right from the rightmost lane. */
function laneFor(scene: ConstructorScene, side: Approach, maneuver: Maneuver, current: number): number {
  const n = lanesAt(scene.layout, side);
  if (maneuver === "left" || maneuver === "uturn") return 1;
  if (maneuver === "right") return n;
  return Math.min(current, n);
}

export function updateVehicle(scene: ConstructorScene, id: string, patch: VehiclePatch): ConstructorScene {
  const v = scene.participants.find((p): p is Vehicle => p.id === id && isVehicle(p));
  if (!v) return scene;
  if (patch.label !== undefined && scene.participants.some((p) => p.id !== id && isDriving(p) && p.label === patch.label)) return scene;

  let next: Vehicle = { ...v };
  if (patch.label !== undefined) next.label = patch.label;
  if (patch.maneuver !== undefined) next.maneuver = patch.maneuver;
  if (patch.lane !== undefined) next.lane = Math.max(1, Math.min(patch.lane, lanesAt(scene.layout, next.from)));
  if (patch.from !== undefined && patch.from !== v.from) {
    next.from = patch.from;
    next.lane = freeLane(scene, patch.from, id) ?? 1;
  }
  if ((patch.maneuver !== undefined || patch.from !== undefined) && patch.lane === undefined) {
    next.lane = laneFor(scene, next.from, next.maneuver, next.lane);
  }
  if (next.kind === "emergency" && patch.siren !== undefined) next = { ...next, siren: patch.siren };
  if (next.kind === "car" && patch.isMe !== undefined) next = patch.isMe ? { ...next, isMe: true } : withoutMe(next);

  const participants = scene.participants.map((p) => {
    if (p.id === id) return next;
    return patch.isMe ? withoutMe(p) : p;
  });
  return withParticipants(scene, participants);
}

export function updatePedestrian(scene: ConstructorScene, id: string, patch: PedestrianPatch): ConstructorScene {
  const target = scene.participants.find((p) => p.id === id && p.kind === "pedestrian");
  if (!target) return scene;
  const base = patch.crosswalk ? setCrosswalk(scene, patch.crosswalk, true) : scene;
  return withParticipants(
    base,
    base.participants.map((p) => (p.id === id && p.kind === "pedestrian" ? { ...p, ...patch } : p)),
  );
}

export function removeParticipant(scene: ConstructorScene, id: string): ConstructorScene {
  if (!scene.participants.some((p) => p.id === id)) return scene;
  return withParticipants(
    scene,
    scene.participants.filter((p) => p.id !== id),
  );
}

// ---------- Approaches ----------

const INVERSE: Record<LightState, LightState> = { green: "red", red: "green", yellow: "red" };
const lit = (scene: ConstructorScene) => presentApproaches(scene.layout).filter((a) => controlAt(scene, a).kind === "light");

function setControlRaw(scene: ConstructorScene, side: Approach, control: Control): ConstructorScene {
  const cfg = scene.approaches[side];
  return { ...scene, approaches: { ...scene.approaches, [side]: { ...cfg, control } } };
}

/**
 * Sets the regulation of one approach. Traffic lights work as one junction cycle:
 * - the first light placed puts lights on every approach (this one and the opposite get its colour, the crossing
 *   road the inverse colour); changing a colour updates the cycle the same way; arrows stay per approach;
 * - switching one approach away from a light removes the lights from the whole junction.
 */
export function setControl(scene: ConstructorScene, side: Approach, control: Control): ConstructorScene {
  const present = presentApproaches(scene.layout);
  if (!present.includes(side)) return scene;
  const hadLights = lit(scene).length > 0;
  const current = controlAt(scene, side);

  if (control.kind === "light") {
    const colourChanged = current.kind !== "light" || current.state !== control.state || !hadLights;
    let next = scene;
    if (colourChanged) {
      for (const a of present) {
        const state = a === side || a === opposite(side) ? control.state : INVERSE[control.state];
        const old = controlAt(next, a);
        const arrow = a === side ? control.arrow : old.kind === "light" ? old.arrow : undefined;
        next = setControlRaw(next, a, arrow ? { kind: "light", state, arrow } : { kind: "light", state });
      }
      return next;
    }
    return setControlRaw(scene, side, control);
  }

  let next = setControlRaw(scene, side, control);
  if (hadLights && current.kind === "light") {
    for (const a of present) if (a !== side && controlAt(next, a).kind === "light") next = setControlRaw(next, a, { kind: "none" });
  }
  return next;
}

/** Turns the crosswalk on an approach on or off. Off also removes the pedestrians standing on it. */
export function setCrosswalk(scene: ConstructorScene, side: Approach, on: boolean): ConstructorScene {
  if (!!scene.approaches[side]?.crosswalk === on) return scene;
  const cfg = scene.approaches[side] ?? { control: { kind: "none" } as Control };
  const approaches = { ...scene.approaches, [side]: on ? { ...cfg, crosswalk: true } : { control: cfg.control } };
  const participants = on ? scene.participants : scene.participants.filter((p) => !(p.kind === "pedestrian" && p.crosswalk === side));
  return { ...scene, approaches, participants };
}

/** Lane count of an approach (1–3). Vehicles in lanes that no longer exist move to the last lane. */
export function setLanes(scene: ConstructorScene, side: Approach, lanes: number): ConstructorScene {
  const n = Math.max(1, Math.min(MAX_LANES, Math.round(lanes)));
  if (lanesAt(scene.layout, side) === n) return scene;
  const layout = { ...scene.layout, lanes: { ...scene.layout.lanes, [side]: n } };
  const participants = scene.participants.map((p) => (isDriving(p) && p.from === side && p.lane > n ? { ...p, lane: n } : p));
  return { ...scene, layout, participants };
}

// ---------- Layout ----------

/** Removes everything on the closed side of a T junction (vehicles from it, pedestrians on it, its regulation). */
function dropClosedSide(scene: ConstructorScene): ConstructorScene {
  const closed = closedSide(scene.layout);
  if (!closed) return scene;
  const approaches = { ...scene.approaches };
  delete approaches[closed];
  const participants = scene.participants.filter((p) => (isDriving(p) ? p.from !== closed : p.crosswalk !== closed));
  return { ...scene, approaches, participants };
}

export function setLayoutType(scene: ConstructorScene, type: "cross" | "T"): ConstructorScene {
  if (scene.layout.type === type) return scene;
  return dropClosedSide({ ...scene, layout: { ...scene.layout, type, rotation: 0 } });
}

/** Turns a T junction 90° clockwise (nothing for a cross). */
export function rotateT(scene: ConstructorScene): ConstructorScene {
  if (scene.layout.type !== "T") return scene;
  const rotation = ((scene.layout.rotation + 90) % 360) as 0 | 90 | 180 | 270;
  return dropClosedSide({ ...scene, layout: { ...scene.layout, rotation } });
}

/** «Очистить»: no participants, no regulation, one lane everywhere; the junction type stays. */
export function clearScene(scene: ConstructorScene): ConstructorScene {
  if (scene.participants.length === 0 && Object.keys(scene.approaches).length === 0 && Object.keys(scene.layout.lanes).length === 0) return scene;
  return { ...scene, layout: { ...scene.layout, lanes: {} }, approaches: {}, participants: [] };
}
