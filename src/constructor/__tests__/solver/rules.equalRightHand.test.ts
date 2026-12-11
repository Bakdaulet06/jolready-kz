import { describe, expect, it } from "vitest";
import { equalRightHand } from "../../solver/rules/index.ts";
import { CITATIONS } from "../../solver/citations.ts";
import { car, light, main, mk, yieldSign } from "../helpers.ts";

describe("rule: equalRightHand", () => {
  const equal = mk([]);

  it("applies to adjacent approaches of the same class, never with lights", () => {
    expect(equalRightHand.applies(equal, car("A", "S"), car("B", "E"))).toBe(true);
    expect(equalRightHand.applies(equal, car("A", "S"), car("B", "N"))).toBe(false);
    const lit = mk([], { approaches: { N: light("green"), S: light("green"), E: light("red"), W: light("red") } });
    expect(equalRightHand.applies(lit, car("A", "S"), car("B", "E"))).toBe(false);
  });

  it("the one with the other on its right yields", () => {
    expect(equalRightHand.decide(equal, car("A", "S"), car("B", "E"))).toMatchObject({ yields: "A", to: "B" });
    expect(equalRightHand.decide(equal, car("A", "S"), car("B", "W"))).toMatchObject({ yields: "B", to: "A" });
    expect(equalRightHand.decide(equal, car("A", "N"), car("B", "W"))).toMatchObject({ yields: "A", to: "B" });
  });

  it("uses the main-road citation between two vehicles on a bending main road", () => {
    const bend = mk([], { approaches: { S: main(["S", "E"]), E: main(["S", "E"]), N: yieldSign, W: yieldSign } });
    expect(equalRightHand.decide(bend, car("A", "S", "left"), car("B", "E"))).toMatchObject({ yields: "A", to: "B", citation: CITATIONS.mainRoadRightHand });
  });
});
