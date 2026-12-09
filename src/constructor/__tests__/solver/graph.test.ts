import { describe, expect, it } from "vitest";
import { layer } from "../../solver/graph.ts";

const e = (from: string, to: string) => ({ from, to, ruleId: "r" });

describe("layer", () => {
  it("puts independent participants in one step, keeping input order", () => {
    expect(layer(["A", "B", "C"], [])).toEqual({ ok: true, steps: [["A", "B", "C"]] });
  });

  it("orders a chain and lets others join the first free step", () => {
    expect(layer(["A", "B", "C", "D"], [e("B", "A"), e("A", "C")])).toEqual({ ok: true, steps: [["B", "D"], ["A"], ["C"]] });
  });

  it("waits for all winners", () => {
    expect(layer(["A", "B", "C"], [e("B", "A"), e("C", "A"), e("B", "C")])).toEqual({ ok: true, steps: [["B"], ["C"], ["A"]] });
  });

  it("finds a cycle where each one waits for the next", () => {
    const r = layer(["A", "B", "C", "X"], [e("B", "A"), e("C", "B"), e("A", "C")]);
    if (r.ok) throw new Error("expected a cycle");
    expect(r.cycle).toEqual(["A", "B", "C"]);
    expect(r.cycleEdges).toEqual([e("B", "A"), e("C", "B"), e("A", "C")]);
  });
});
