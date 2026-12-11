// Bridge between the lessons' `Scene` (src/types.ts) and the constructor's scene, so constructor situations
// can become lesson tasks later and lesson scenarios can open in the constructor.
// Each direction returns null when the other side can't express the scene:
// - lesson → constructor: the "straight" layout (no junction), the «Въезд запрещён» sign, strips, courtyards
//   and scooters riding beside the road (`place`). Buses and scooters in lanes map to the same kinds.
// - constructor → lesson: U-turns, emergency vehicles, light arrows and the plate 7.13 (bending main road).
// Lanes: lesson roads count both directions; the constructor counts incoming lanes per approach (total ÷ 2).
// A lesson crosswalk with `pedestrian: true` becomes a pedestrian with id "P-<side>"; directions are not kept.
import type { Scene, SceneCar, SceneCrosswalk, SceneLight, SceneRoad, SceneSign, Side } from "../../types.ts";
import {
  APPROACHES,
  SCENE_VERSION,
  canonical,
  closedSide,
  lanesAt,
  presentApproaches,
  type Approach,
  type ApproachConfig,
  type ConstructorScene,
  type Participant,
} from "./scene.ts";

const ROTATION: Record<Approach, 0 | 90 | 180 | 270> = { N: 0, E: 90, S: 180, W: 270 };
const SIGN_FROM_LESSON = { mainRoad: "main", giveWay: "yield", stop: "stop" } as const;
const SIGN_TO_LESSON = { main: "mainRoad", yield: "giveWay", stop: "stop" } as const;

const axis = (a: Approach): "NS" | "EW" => (a === "N" || a === "S" ? "NS" : "EW");

export const pedestrianIdAt = (a: Approach) => `P-${a}`;

export function fromLessonScene(scene: Scene): ConstructorScene | null {
  if (scene.layout === "straight") return null;
  // Strips, courtyards and scooters off the roadway have no place in the constructor model.
  if (scene.strips?.length || scene.courtyards?.length || scene.cars.some((c) => c.place || c.courtyard)) return null;
  const layout: ConstructorScene["layout"] = {
    type: scene.layout,
    rotation: scene.layout === "T" ? ROTATION[scene.closed ?? "N"] : 0,
    lanes: {},
  };
  const present = presentApproaches(layout);

  for (const a of present) {
    const road = scene.roads.find((r) => r.dir === axis(a));
    if (road) layout.lanes[a] = Math.max(1, Math.floor(road.lanes / 2));
  }

  const approaches: Partial<Record<Approach, ApproachConfig>> = {};
  const set = (a: Approach, patch: Partial<ApproachConfig>) => {
    approaches[a] = { control: { kind: "none" }, ...approaches[a], ...patch };
  };
  for (const s of scene.signs) {
    if (s.kind === "noEntry") return null;
    set(s.at, { control: { kind: "sign", sign: SIGN_FROM_LESSON[s.kind] } });
  }
  for (const l of scene.light ?? []) set(l.at, { control: { kind: "light", state: l.state } });

  const participants: Participant[] = [];
  for (const c of scene.crosswalks ?? []) {
    set(c.at, { crosswalk: true });
    if (c.pedestrian) participants.push({ id: pedestrianIdAt(c.at), kind: "pedestrian", crosswalk: c.at, direction: "cw" });
  }
  const cars: Participant[] = scene.cars.map((c): Participant => {
    const base = { id: c.id, from: c.from, lane: c.lane ?? 1, maneuver: c.turn, label: c.label };
    if (c.kind === "bus") return { ...base, kind: "bus" };
    const me = c.isPlayer ? { isMe: true } : {};
    return c.kind === "scooter" ? { ...base, kind: "scooter", ...me } : { ...base, kind: "car", ...me };
  });

  return canonical({ version: SCENE_VERSION, layout, approaches, participants: [...cars, ...participants] });
}

export function toLessonScene(scene: ConstructorScene): Scene | null {
  const present = presentApproaches(scene.layout);
  const signs: SceneSign[] = [];
  const light: SceneLight[] = [];
  const crosswalks: SceneCrosswalk[] = [];

  for (const a of APPROACHES) {
    const cfg = scene.approaches[a];
    if (!cfg || !present.includes(a)) continue;
    const c = cfg.control;
    if (c.kind === "sign") {
      if (c.mainDirection) return null;
      signs.push({ kind: SIGN_TO_LESSON[c.sign], at: a });
    } else if (c.kind === "light") {
      if (c.arrow) return null;
      light.push({ at: a, state: c.state });
    }
    if (cfg.crosswalk) {
      const pedestrian = scene.participants.some((p) => p.kind === "pedestrian" && p.crosswalk === a);
      crosswalks.push(pedestrian ? { at: a, pedestrian: true } : { at: a });
    }
  }

  const cars: SceneCar[] = [];
  for (const p of scene.participants) {
    if (p.kind === "pedestrian") continue;
    if (p.kind === "emergency" || p.maneuver === "uturn") return null;
    const kind = p.kind === "car" ? {} : { kind: p.kind };
    const me = p.kind !== "bus" && p.isMe ? { isPlayer: true } : {};
    cars.push({ id: p.id, from: p.from as Side, turn: p.maneuver, lane: p.lane, ...kind, ...me, label: p.label });
  }

  const roads: SceneRoad[] = (["NS", "EW"] as const).flatMap((dir) => {
    const sides = present.filter((a) => axis(a) === dir);
    if (sides.length === 0) return [];
    const lanes = 2 * Math.max(...sides.map((a) => lanesAt(scene.layout, a)));
    return [{ id: dir.toLowerCase(), dir, lanes }];
  });

  const closed = closedSide(scene.layout);
  return {
    layout: scene.layout.type,
    ...(closed ? { closed } : {}),
    roads,
    signs,
    ...(light.length > 0 ? { light } : {}),
    cars,
    ...(crosswalks.length > 0 ? { crosswalks } : {}),
  };
}
