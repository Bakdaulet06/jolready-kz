import { describe, expect, it } from "vitest";
import { prioritySigns } from "../../solver/rules/index.ts";
import { car, light, main, mk, stopSign, yieldSign } from "../helpers.ts";

describe("rule: prioritySigns", () => {
  const signs = mk([], { approaches: { S: main(), E: yieldSign, W: stopSign } });

  it("applies between main and secondary only", () => {
    expect(prioritySigns.applies(signs, car("A", "S"), car("B", "E"))).toBe(true);
    expect(prioritySigns.applies(signs, car("A", "S"), car("B", "N"))).toBe(false);
    expect(prioritySigns.applies(signs, car("A", "E"), car("B", "W"))).toBe(false);
    expect(prioritySigns.applies(mk([]), car("A", "S"), car("B", "E"))).toBe(false);
  });

  it("is ignored when there are lights", () => {
    const lit = mk([], { approaches: { N: light("green"), S: light("green"), E: light("red"), W: light("red") } });
    expect(prioritySigns.applies(lit, car("A", "S"), car("B", "E"))).toBe(false);
  });

  it("the secondary vehicle yields, citing its own sign", () => {
    expect(prioritySigns.decide(signs, car("B", "E"), car("A", "S", "right"))).toMatchObject({ yields: "B", to: "A", citation: { signRefId: "sign-2.4" } });
    expect(prioritySigns.decide(signs, car("A", "S"), car("C", "W"))).toMatchObject({ yields: "C", to: "A", citation: { signRefId: "sign-2.5" } });
  });

  it("follows a bending main road", () => {
    const bend = mk([], { approaches: { S: main(["S", "E"]), E: main(["S", "E"]), N: yieldSign, W: yieldSign } });
    expect(prioritySigns.decide(bend, car("A", "N"), car("B", "E"))).toMatchObject({ yields: "A", to: "B" });
    expect(prioritySigns.applies(bend, car("A", "S"), car("B", "E"))).toBe(false);
  });
});
