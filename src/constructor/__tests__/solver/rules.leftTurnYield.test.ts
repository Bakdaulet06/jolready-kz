import { describe, expect, it } from "vitest";
import { leftTurnYield } from "../../solver/rules/index.ts";
import { CITATIONS } from "../../solver/citations.ts";
import { car, light, mk } from "../helpers.ts";

describe("rule: leftTurnYield", () => {
  const equal = mk([]);

  it("applies to opposite approaches when exactly one turns left or U-turns", () => {
    expect(leftTurnYield.applies(equal, car("A", "S", "left"), car("B", "N"))).toBe(true);
    expect(leftTurnYield.applies(equal, car("A", "S", "uturn"), car("B", "N", "right"))).toBe(true);
    expect(leftTurnYield.applies(equal, car("A", "S", "left"), car("B", "N", "left"))).toBe(false);
    expect(leftTurnYield.applies(equal, car("A", "S", "left"), car("B", "E"))).toBe(false);
  });

  it("the turning vehicle yields; the citation depends on lights", () => {
    expect(leftTurnYield.decide(equal, car("B", "N"), car("A", "S", "left"))).toMatchObject({ yields: "A", to: "B", citation: CITATIONS.leftTurnUnregulated });
    const lit = mk([], { approaches: { N: light("green"), S: light("green"), E: light("red"), W: light("red") } });
    expect(leftTurnYield.decide(lit, car("A", "S", "left"), car("B", "N"))).toMatchObject({ yields: "A", citation: CITATIONS.leftTurnLight });
  });
});
