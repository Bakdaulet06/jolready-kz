import { describe, expect, it } from "vitest";
import { trafficLight } from "../../solver/rules/index.ts";
import { signalFor } from "../../solver/rules/trafficLight.ts";
import type { Vehicle } from "../../model/scene.ts";
import { amb, car, light, mk, ped } from "../helpers.ts";

const lights = mk([], { approaches: { N: light("red"), S: light("red", "left"), E: light("green", undefined, true), W: light("yellow", undefined, true) } });

describe("rule: trafficLight", () => {
  it("reads the signal for each vehicle", () => {
    expect(signalFor(lights, car("A", "S", "left") as Vehicle)).toBe("arrow");
    expect(signalFor(lights, car("A", "S", "uturn") as Vehicle)).toBe("arrow");
    expect(signalFor(lights, car("A", "S", "straight") as Vehicle)).toBe("stop");
    expect(signalFor(lights, car("A", "E") as Vehicle)).toBe("green");
    expect(signalFor(lights, car("A", "W") as Vehicle)).toBe("stop");
    expect(signalFor(mk([]), car("A", "W") as Vehicle)).toBe("none");
  });

  it("blocks vehicles on red / yellow and pedestrians while their arm has green or yellow", () => {
    expect(trafficLight.blocked!(lights, car("A", "N"))).not.toBeNull();
    expect(trafficLight.blocked!(lights, car("A", "W"))).not.toBeNull();
    expect(trafficLight.blocked!(lights, car("A", "S", "left"))).toBeNull();
    expect(trafficLight.blocked!(lights, amb("Z", "N"))).toBeNull();
    expect(trafficLight.blocked!(lights, ped("P", "E"))).not.toBeNull();
    expect(trafficLight.blocked!(lights, ped("P", "W"))).not.toBeNull();
    expect(trafficLight.blocked!(mk([]), car("A", "N"))).toBeNull();
  });

  it("an arrow yields to green; green vs green is left to other rules", () => {
    expect(trafficLight.applies(lights, car("A", "S", "left"), car("B", "E"))).toBe(true);
    expect(trafficLight.decide(lights, car("B", "E"), car("A", "S", "left"))).toMatchObject({ yields: "A", to: "B" });
    const greens = mk([], { approaches: { N: light("green"), S: light("green"), E: light("red"), W: light("red") } });
    expect(trafficLight.applies(greens, car("A", "S", "left"), car("B", "N"))).toBe(false);
  });
});
