import { describe, expect, it } from "vitest";
import { emergency } from "../../solver/rules/index.ts";
import { amb, car, mk, ped } from "../helpers.ts";

describe("rule: emergency", () => {
  const s = mk([]);
  it("applies when exactly one has a siren on", () => {
    expect(emergency.applies(s, amb("B", "W"), car("A", "S"))).toBe(true);
    expect(emergency.applies(s, amb("B", "W", "straight", false), car("A", "S"))).toBe(false);
    expect(emergency.applies(s, amb("B", "W"), amb("A", "S"))).toBe(false);
  });
  it("makes the other one yield, pedestrians included", () => {
    expect(emergency.decide(s, car("A", "S"), amb("B", "W"))).toMatchObject({ yields: "A", to: "B" });
    expect(emergency.decide(s, amb("B", "W"), ped("P", "N"))).toMatchObject({ yields: "P", to: "B" });
  });
});
