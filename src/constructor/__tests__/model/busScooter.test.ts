import { describe, expect, it } from "vitest";
import type { Scene } from "../../../types.ts";
import { fromLessonScene, toLessonScene } from "../../model/adapter.ts";
import { decodeScene, encodeScene } from "../../model/encode.ts";
import { SCENE_VERSION, canonical, type ConstructorScene } from "../../model/scene.ts";
import { geometryOf, vehiclePath } from "../../render/geometry.ts";
import { REGISTRY } from "../../render/registry.ts";
import { solve } from "../../solver/index.ts";

const scene: ConstructorScene = {
  version: SCENE_VERSION,
  layout: { type: "cross", rotation: 0, lanes: { W: 2 } },
  approaches: {},
  participants: [
    { id: "A", kind: "car", from: "S", lane: 1, maneuver: "straight", isMe: true, label: "A" },
    { id: "BRT", kind: "bus", from: "W", lane: 2, maneuver: "straight", label: "BRT" },
    { id: "K", kind: "scooter", from: "E", lane: 1, maneuver: "right", isMe: false, label: "K" },
  ],
};

describe("bus and scooter in the constructor", () => {
  it("survive a share link round trip; old links still decode", () => {
    expect(decodeScene(encodeScene(scene))).toEqual(canonical(scene));
    const me = { ...scene, participants: [{ id: "K", kind: "scooter", from: "E", lane: 1, maneuver: "left", isMe: true, label: "K" } as const] };
    expect(decodeScene(encodeScene(me))).toEqual(canonical(me));
    // A car-only link is encoded exactly as before (no new codes).
    const cars = { ...scene, participants: [scene.participants[0]] };
    expect(atob(encodeScene(cars).replace(/-/g, "+").replace(/_/g, "/"))).toContain("cS1s*A");
  });

  it("rejects a bus with a siren or 'me' flag", () => {
    const bad = (token: string) => btoa(`1|c01111||${token}`).replace(/=+$/, "");
    expect(decodeScene(bad("bW2s!BRT"))).toBeNull();
    expect(decodeScene(bad("bW2s*BRT"))).toBeNull();
    expect(decodeScene(bad("bW2sBRT"))).not.toBeNull();
  });

  it("the solver answers «unsupported» instead of guessing", () => {
    const r = solve(scene);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.kind).toBe("unsupported");
      if (r.kind === "unsupported") expect(r.highlight.sort()).toEqual(["BRT", "K"]);
    }
  });

  it("are registered with defaults and the shared vehicle path", () => {
    expect(REGISTRY.bus.defaults("X", "N")).toMatchObject({ kind: "bus", from: "N", lane: 1 });
    expect(REGISTRY.scooter.defaults("Y", "S")).toMatchObject({ kind: "scooter", from: "S" });
    const g = geometryOf(scene);
    const bus = scene.participants[1] as Extract<ConstructorScene["participants"][number], { kind: "bus" }>;
    expect(REGISTRY.bus.path(g, bus)).toEqual(vehiclePath(g, bus));
  });
});

describe("adapter with the new kinds", () => {
  const lesson: Scene = {
    layout: "cross",
    roads: [
      { id: "ns", dir: "NS", lanes: 2 },
      { id: "ew", dir: "EW", lanes: 4 },
    ],
    signs: [],
    cars: [
      { id: "A", from: "S", turn: "straight", lane: 1, isPlayer: true, label: "A" },
      { id: "B", from: "W", turn: "straight", lane: 2, kind: "bus", label: "BRT" },
      { id: "K", from: "E", turn: "right", lane: 2, kind: "scooter", label: "K" },
    ],
  };

  it("maps buses and scooters both ways", () => {
    const c = fromLessonScene(lesson)!;
    expect(c.participants.map((p) => p.kind)).toEqual(["car", "bus", "scooter"]);
    expect(toLessonScene(c)!.cars).toEqual(lesson.cars);
  });

  it("returns null for strips, courtyards and scooters beside the road", () => {
    expect(fromLessonScene({ ...lesson, strips: [{ kind: "brtLane", at: "W" }] })).toBeNull();
    expect(fromLessonScene({ ...lesson, courtyards: [{ id: "y", at: "W", along: 60 }] })).toBeNull();
    const k = { ...lesson.cars[2], place: "bikePath" as const };
    expect(fromLessonScene({ ...lesson, cars: [lesson.cars[0], k] })).toBeNull();
  });
});
