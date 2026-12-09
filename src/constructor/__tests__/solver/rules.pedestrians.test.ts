import { describe, expect, it } from "vitest";
import { pedestrians } from "../../solver/rules/index.ts";
import { CITATIONS } from "../../solver/citations.ts";
import { car, mk, ped } from "../helpers.ts";

describe("rule: pedestrians", () => {
  const s = mk([]);

  it("applies only between a vehicle and a pedestrian", () => {
    expect(pedestrians.applies(s, car("A", "S"), ped("P", "N"))).toBe(true);
    expect(pedestrians.applies(s, ped("P", "N"), car("A", "S"))).toBe(true);
    expect(pedestrians.applies(s, car("A", "S"), car("B", "E"))).toBe(false);
  });

  it("the vehicle yields: turning text when it turns onto the crossing, crosswalk text otherwise", () => {
    expect(pedestrians.decide(s, car("A", "S", "right"), ped("P", "E"))).toMatchObject({ yields: "A", to: "P", citation: CITATIONS.pedestrianTurning });
    expect(pedestrians.decide(s, ped("P", "N"), car("A", "S"))).toMatchObject({ yields: "A", to: "P" });
    expect(pedestrians.decide(s, ped("P", "N"), car("A", "S")).citation).toBeUndefined();
    expect(pedestrians.decide(s, ped("P", "S"), car("A", "S", "left")).citation).toBeUndefined();
  });
});
