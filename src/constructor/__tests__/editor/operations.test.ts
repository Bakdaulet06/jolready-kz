import { describe, expect, it } from "vitest";
import {
  addParticipant,
  clearScene,
  defaultSide,
  freeLane,
  removeParticipant,
  rotateT,
  setControl,
  setCrosswalk,
  setLanes,
  setLayoutType,
  updatePedestrian,
  updateVehicle,
} from "../../editor/operations.ts";
import { controlAt, emptyScene, vehicles, type Vehicle } from "../../model/scene.ts";
import { car, mk, ped } from "../helpers.ts";

describe("adding participants", () => {
  it("adds a car with the next free letter and selects it", () => {
    const { scene, select } = addParticipant(mk([car("A", "S")]), "car", "E");
    expect(scene.participants.at(-1)).toMatchObject({ id: "B", label: "B", kind: "car", from: "E", lane: 1, maneuver: "straight" });
    expect(select).toBe("B");
  });

  it("selects the existing car when the approach is full", () => {
    const start = mk([car("A", "S")]);
    const r = addParticipant(start, "car", "S");
    expect(r.scene).toBe(start);
    expect(r.select).toBe("A");
  });

  it("uses a free lane on a multi-lane approach", () => {
    const r = addParticipant(mk([car("A", "S")], { layout: { lanes: { S: 2 } } }), "car", "S");
    expect(r.scene.participants.at(-1)).toMatchObject({ from: "S", lane: 2 });
  });

  it("«Машина Я» takes the mark from any other car", () => {
    const start = mk([car("A", "S", "straight", 1, true)]);
    const { scene } = addParticipant(start, "me", "E");
    expect(vehicles(scene).filter((v) => v.kind === "car" && v.isMe).map((v) => v.id)).toEqual(["B"]);
  });

  it("adds an emergency vehicle with its siren on", () => {
    expect(addParticipant(emptyScene(), "emergency", "W").scene.participants[0]).toMatchObject({ kind: "emergency", siren: true, from: "W" });
  });

  it("a pedestrian turns the crosswalk on", () => {
    const { scene, select } = addParticipant(emptyScene(), "pedestrian", "N");
    expect(scene.approaches.N?.crosswalk).toBe(true);
    expect(select).toBe("P-N");
  });

  it("ignores the closed side of a T junction", () => {
    const t = mk([], { layout: { type: "T", rotation: 0 } });
    expect(addParticipant(t, "car", "N").scene).toBe(t);
  });

  it("fills empty approaches first when no side is given", () => {
    expect(defaultSide(emptyScene(), "car")).toBe("S");
    expect(defaultSide(mk([car("A", "S")]), "car")).toBe("W");
    expect(defaultSide(mk([car("A", "S"), car("B", "W"), car("C", "E"), car("D", "N")]), "car")).toBeUndefined();
    expect(freeLane(mk([car("A", "S")]), "S")).toBeUndefined();
  });
});

describe("updating participants", () => {
  it("changes the manoeuvre and picks the right lane on a multi-lane approach", () => {
    const s = mk([car("A", "S", "straight", 1)], { layout: { lanes: { S: 2 } } });
    expect(updateVehicle(s, "A", { maneuver: "right" }).participants[0]).toMatchObject({ maneuver: "right", lane: 2 });
    expect(updateVehicle(s, "A", { maneuver: "left" }).participants[0]).toMatchObject({ lane: 1 });
  });

  it("moves to a free lane of the new approach", () => {
    const s = mk([car("A", "S"), car("B", "E")], { layout: { lanes: { E: 2 } } });
    expect(updateVehicle(s, "A", { from: "E" }).participants[0]).toMatchObject({ from: "E", lane: 2 });
  });

  it("refuses a letter another vehicle already has", () => {
    const s = mk([car("A", "S"), car("B", "E")]);
    expect(updateVehicle(s, "A", { label: "B" })).toBe(s);
    expect((updateVehicle(s, "A", { label: "F" }).participants[0] as Vehicle).label).toBe("F");
  });

  it("keeps «Это я» on one car only", () => {
    const s = mk([car("A", "S", "straight", 1, true), car("B", "E")]);
    const next = updateVehicle(s, "B", { isMe: true });
    expect(next.participants.map((p) => p.kind === "car" && !!p.isMe)).toEqual([false, true]);
    expect(updateVehicle(next, "B", { isMe: false }).participants.every((p) => p.kind !== "car" || !p.isMe)).toBe(true);
  });

  it("switches a siren", () => {
    const s = addParticipant(emptyScene(), "emergency", "S").scene;
    expect(updateVehicle(s, "A", { siren: false }).participants[0]).toMatchObject({ siren: false });
  });

  it("moves a pedestrian to another crosswalk, creating it", () => {
    const s = mk([car("A", "S"), car("B", "E"), ped("P", "S")], { approaches: { S: { control: { kind: "none" }, crosswalk: true } } });
    const next = updatePedestrian(s, "P", { crosswalk: "W" });
    expect(next.approaches.W?.crosswalk).toBe(true);
    expect(next.participants[2]).toMatchObject({ crosswalk: "W" });
  });

  it("removes a participant", () => {
    expect(removeParticipant(mk([car("A", "S"), car("B", "E")]), "A").participants.map((p) => p.id)).toEqual(["B"]);
  });
});

describe("regulation", () => {
  it("the first light puts the whole junction on one cycle", () => {
    const s = setControl(emptyScene(), "S", { kind: "light", state: "green" });
    expect(["N", "E", "S", "W"].map((a) => controlAt(s, a as "N"))).toEqual([
      { kind: "light", state: "green" },
      { kind: "light", state: "red" },
      { kind: "light", state: "green" },
      { kind: "light", state: "red" },
    ]);
  });

  it("changing a colour flips the cycle; an arrow changes only its approach", () => {
    let s = setControl(emptyScene(), "S", { kind: "light", state: "green" });
    s = setControl(s, "E", { kind: "light", state: "green" });
    expect(controlAt(s, "S")).toEqual({ kind: "light", state: "red" });
    expect(controlAt(s, "W")).toEqual({ kind: "light", state: "green" });
    s = setControl(s, "S", { kind: "light", state: "red", arrow: "left" });
    expect(controlAt(s, "S")).toEqual({ kind: "light", state: "red", arrow: "left" });
    expect(controlAt(s, "N")).toEqual({ kind: "light", state: "red" });
  });

  it("switching one approach off lights removes them everywhere", () => {
    let s = setControl(emptyScene(), "S", { kind: "light", state: "green" });
    s = setControl(s, "S", { kind: "sign", sign: "main" });
    expect(controlAt(s, "S")).toEqual({ kind: "sign", sign: "main" });
    expect(controlAt(s, "N")).toEqual({ kind: "none" });
  });

  it("signs are per approach", () => {
    const s = setControl(emptyScene(), "E", { kind: "sign", sign: "yield" });
    expect(controlAt(s, "E")).toEqual({ kind: "sign", sign: "yield" });
    expect(controlAt(s, "W")).toEqual({ kind: "none" });
  });

  it("removing a crosswalk removes its pedestrians", () => {
    const s = addParticipant(emptyScene(), "pedestrian", "S").scene;
    const next = setCrosswalk(s, "S", false);
    expect(next.participants).toEqual([]);
    expect(next.approaches.S?.crosswalk).toBeUndefined();
  });

  it("fewer lanes moves vehicles to the last lane", () => {
    const s = mk([car("A", "S", "right", 3)], { layout: { lanes: { S: 3 } } });
    expect(setLanes(s, "S", 2).participants[0]).toMatchObject({ lane: 2 });
    expect(setLanes(s, "S", 9).layout.lanes.S).toBe(3);
  });
});

describe("layout", () => {
  it("switching to T drops what was on the closed side", () => {
    const s = mk([car("A", "N"), car("B", "S"), ped("P", "N")], { approaches: { N: { control: { kind: "sign", sign: "yield" }, crosswalk: true } } });
    const t = setLayoutType(s, "T");
    expect(t.layout).toMatchObject({ type: "T", rotation: 0 });
    expect(t.participants.map((p) => p.id)).toEqual(["B"]);
    expect(t.approaches.N).toBeUndefined();
  });

  it("rotates a T clockwise and does nothing on a cross", () => {
    const t = rotateT(setLayoutType(mk([car("A", "E"), car("B", "S")]), "T"));
    expect(t.layout.rotation).toBe(90);
    expect(t.participants.map((p) => p.id)).toEqual(["B"]);
    const cross = mk([]);
    expect(rotateT(cross)).toBe(cross);
  });

  it("clear keeps the junction type", () => {
    const t = setLayoutType(mk([car("A", "S")], { layout: { lanes: { S: 2 } } }), "T");
    expect(clearScene(t)).toMatchObject({ layout: { type: "T", lanes: {} }, approaches: {}, participants: [] });
    const empty = emptyScene();
    expect(clearScene(empty)).toBe(empty);
  });
});
