import { describe, expect, it } from "vitest";
import { C, carPosition, carRoute, exitSide, heading, laneOffset, queueIndexes, rightOf, roadWidth } from "./geometry.ts";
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

  it("queues cars in the same lane behind each other", () => {
    const cars = [
      { id: "x", from: "S", turn: "straight", lane: 1, color: "", label: "" },
      { id: "y", from: "S", turn: "straight", lane: 1, color: "", label: "" },
      { id: "z", from: "S", turn: "straight", lane: 2, color: "", label: "" },
    ] as const;
    expect(queueIndexes([...cars])).toEqual({ x: 0, y: 1, z: 0 });
  });
});
