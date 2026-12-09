// Small builders for constructor tests.
import {
  SCENE_VERSION,
  type Approach,
  type ApproachConfig,
  type ConstructorScene,
  type Maneuver,
  type Participant,
} from "../model/scene.ts";

export function mk(
  participants: Participant[],
  opts: { layout?: Partial<ConstructorScene["layout"]>; approaches?: Partial<Record<Approach, ApproachConfig>> } = {},
): ConstructorScene {
  return {
    version: SCENE_VERSION,
    layout: { type: "cross", rotation: 0, lanes: {}, ...opts.layout },
    approaches: opts.approaches ?? {},
    participants,
  };
}

export const car = (id: string, from: Approach, maneuver: Maneuver = "straight", lane = 1, isMe = false): Participant =>
  isMe ? { id, kind: "car", from, lane, maneuver, isMe: true, label: id } : { id, kind: "car", from, lane, maneuver, label: id };

export const amb = (id: string, from: Approach, maneuver: Maneuver = "straight", siren = true, lane = 1): Participant => ({
  id,
  kind: "emergency",
  from,
  lane,
  maneuver,
  siren,
  label: id,
});

export const ped = (id: string, crosswalk: Approach): Participant => ({ id, kind: "pedestrian", crosswalk, direction: "cw" });

export const main = (mainDirection?: Approach[]): ApproachConfig => ({
  control: mainDirection ? { kind: "sign", sign: "main", mainDirection } : { kind: "sign", sign: "main" },
});
export const yieldSign: ApproachConfig = { control: { kind: "sign", sign: "yield" } };
export const stopSign: ApproachConfig = { control: { kind: "sign", sign: "stop" } };
export const light = (state: "red" | "yellow" | "green", arrow?: "left" | "right", crosswalk = false): ApproachConfig => ({
  control: arrow ? { kind: "light", state, arrow } : { kind: "light", state },
  ...(crosswalk ? { crosswalk: true } : {}),
});
export const crosswalk: ApproachConfig = { control: { kind: "none" }, crosswalk: true };
