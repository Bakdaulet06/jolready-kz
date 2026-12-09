import { describe, expect, it } from "vitest";
import { CX, CY, H, W, geometryOf, pedestrianPath, pedestrianPosition, vehiclePath, vehiclePosition } from "../../render/geometry.ts";
import { PRESETS } from "../../model/presets.ts";
import { isPedestrian, isVehicle, type Pedestrian, type Vehicle } from "../../model/scene.ts";
import { car, mk, ped } from "../helpers.ts";

const v = (p: ReturnType<typeof car>) => p as Vehicle;

describe("canvas geometry", () => {
  it("draws a one-lane cross like the design (160-wide roads centred on 280 × 220)", () => {
    const g = geometryOf(mk([]));
    expect(g.box).toEqual({ x0: 200, x1: 360, y0: 140, y1: 300 });
    expect(g.present).toEqual(["N", "E", "S", "W"]);
  });

  it("widens only the half that has more lanes", () => {
    const g = geometryOf(mk([], { layout: { lanes: { S: 2 } } }));
    expect(g.box.x1 - CX).toBe(104);
    expect(CX - g.box.x0).toBe(80);
    expect(g.outLanes.N).toBe(2);
  });

  it("puts waiting cars on the right-hand side of their road", () => {
    const g = geometryOf(mk([]));
    expect(vehiclePosition(g, v(car("A", "S")))).toMatchObject({ x: CX + 40 });
    expect(vehiclePosition(g, v(car("A", "S"))).y).toBeGreaterThan(g.box.y1);
    expect(vehiclePosition(g, v(car("A", "N"))).x).toBe(CX - 40);
    expect(vehiclePosition(g, v(car("A", "E"))).y).toBe(CY - 40);
    expect(vehiclePosition(g, v(car("A", "W"))).y).toBe(CY + 40);
  });

  it("waits behind a crosswalk", () => {
    const plain = vehiclePosition(geometryOf(mk([])), v(car("A", "S")));
    const zebra = vehiclePosition(geometryOf(mk([], { approaches: { S: { control: { kind: "none" }, crosswalk: true } } })), v(car("A", "S")));
    expect(zebra.y).toBeGreaterThan(plain.y);
  });

  it("ends each manoeuvre in the right lane of the right exit", () => {
    const g = geometryOf(mk([]));
    const end = (m: "straight" | "left" | "right" | "uturn") => vehiclePath(g, v(car("A", "S", m))).at(-1)!;
    expect(end("straight")).toMatchObject({ x: CX + 40 });
    expect(end("straight").y).toBeLessThan(g.box.y0);
    expect(end("left").x).toBeLessThan(g.box.x0);
    expect(end("left").y).toBe(CY - 40); // westbound = north half
    expect(end("right").x).toBeGreaterThan(g.box.x1);
    expect(end("right").y).toBe(CY + 40); // eastbound = south half
    expect(end("uturn").x).toBe(CX - 40); // back down the southbound half
    expect(end("uturn").y).toBeGreaterThan(g.box.y1);
  });

  it("starts every path at the waiting spot", () => {
    const g = geometryOf(mk([]));
    const a = v(car("A", "E", "left"));
    expect(vehiclePath(g, a)[0]).toEqual(vehiclePosition(g, a));
  });

  it("walks pedestrians across the whole arm, cw and ccw in opposite directions", () => {
    const g = geometryOf(mk([], { approaches: { S: { control: { kind: "none" }, crosswalk: true } } }));
    const cw = pedestrianPath(g, ped("P", "S") as Pedestrian);
    expect(cw[0].x).toBeLessThan(g.box.x0);
    expect(cw[1].x).toBeGreaterThan(g.box.x1);
    const ccw = pedestrianPath(g, { ...(ped("P", "S") as Pedestrian), direction: "ccw" });
    expect(ccw[0]).toEqual(cw[1]);
  });

  it("keeps every preset's participants and arrows inside the picture", () => {
    const inside = (p: { x: number; y: number }) => p.x >= 0 && p.x <= W && p.y >= 0 && p.y <= H;
    for (const preset of PRESETS) {
      const g = geometryOf(preset.scene);
      for (const p of preset.scene.participants) {
        if (isVehicle(p)) {
          expect(inside(vehiclePosition(g, p)), `${preset.id} ${p.id}`).toBe(true);
          expect(vehiclePath(g, p).every(inside), `${preset.id} ${p.id} path`).toBe(true);
        }
        if (isPedestrian(p)) expect(inside(pedestrianPosition(g, p)), `${preset.id} ${p.id}`).toBe(true);
      }
    }
  });

  it("drops the closed side of a T junction", () => {
    expect(geometryOf(mk([], { layout: { type: "T", rotation: 0 } })).present).toEqual(["E", "S", "W"]);
  });
});
