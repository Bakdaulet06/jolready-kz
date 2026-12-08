import { describe, expect, it } from "vitest";
import { C, approaches, closedSide, carPosition, carRoute, exitSide, heading, laneOffset, laneStrip, queueIndexes, rightOf, roadWidth } from "./geometry.ts";
import { scenarios } from "../../data/index.ts";

describe("scene geometry", () => {
  it("drives on the right", () => {
    // Heading north, the driver's right is east.
    expect(rightOf(heading("S"))).toEqual({ x: 1, y: 0 });
    // A car arriving from the south sits right of the centre line, below the junction.
    const scene = scenarios.find((s) => s.id === "almaty-abay-dostyk")!.scene;
    const car = scene.cars.find((c) => c.from === "S")!;
    const pos = carPosition(scene, car, 0);
    expect(pos.x).toBeGreaterThan(C);
    expect(pos.y).toBeGreaterThan(C);
  });

  it("sends left and right turns out the correct side", () => {
    const scene = scenarios.find((s) => s.id === "s1-main-road")!.scene; // T junction
    const a = scene.cars.find((c) => c.id === "A")!; // from S, turning left
    const route = carRoute(scene, a, carPosition(scene, a, 0));
    expect(exitSide(route.endHeading)).toBe("W");
    expect(exitSide(carRoute(scene, { ...a, turn: "right" }, carPosition(scene, a, 0)).endHeading)).toBe("E");
  });

  it("gives two-lane roads 120 units and wider roads 36 per lane", () => {
    const two = { id: "a", dir: "NS", lanes: 2 } as const;
    const six = { id: "b", dir: "NS", lanes: 6 } as const;
    expect(roadWidth(two)).toBe(120);
    expect(laneOffset(two, 1)).toBe(30);
    expect(roadWidth(six)).toBe(216);
    expect(laneOffset(six, 3)).toBe(90);
  });

  it("puts lane strips ahead of the player, left to right, one lane wide", () => {
    const scene = scenarios.find((s) => s.id === "s2-left-lane")!.scene;
    const player = scene.cars.find((c) => c.isPlayer)!;
    const pos = carPosition(scene, player, 0);
    const strips = [1, 2, 3].map((k) => laneStrip(scene, player, k));
    // Left to right for a northbound car, starting right of the centre line.
    expect(strips[0].x).toBeGreaterThanOrEqual(C);
    expect(strips[1].x).toBeGreaterThan(strips[0].x);
    expect(strips[2].x).toBeGreaterThan(strips[1].x);
    // Ahead of the car (above it) and roughly one lane (36) wide.
    expect(strips[0].y + strips[0].height).toBeLessThan(pos.y);
    expect(strips[0].width).toBeCloseTo(32);
  });

  it("queues cars in the same lane behind each other", () => {
    const cars = [
      { id: "x", from: "S", turn: "straight", lane: 1, color: "", label: "" },
      { id: "y", from: "S", turn: "straight", lane: 1, color: "", label: "" },
      { id: "z", from: "S", turn: "straight", lane: 2, color: "", label: "" },
    ] as const;
    expect(queueIndexes([...cars])).toEqual({ x: 0, y: 1, z: 0 });
  });
});

describe("T junction closed side", () => {
  const t = scenarios.find((s) => s.id === "s1-main-road")!.scene;
  it("has no road to the north by default, as before", () => {
    expect(approaches(t).sort()).toEqual(["E", "S", "W"]);
    expect(closedSide(t)).toBe("N");
  });
  it("can close any other side", () => {
    expect(approaches({ ...t, closed: "E" }).sort()).toEqual(["N", "S", "W"]);
  });
  it("cross and straight scenes have no closed side", () => {
    const cross = scenarios.find((s) => s.id === "almaty-abay-dostyk")!.scene;
    expect(closedSide(cross)).toBeUndefined();
    expect(approaches(cross).sort()).toEqual(["E", "N", "S", "W"]);
  });
});
