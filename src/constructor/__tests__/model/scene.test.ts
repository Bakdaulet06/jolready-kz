import { describe, expect, it } from "vitest";
import { closedSide, exitOf, isAdjacent, leftOf, nextLabel, opposite, presentApproaches, rightOf, signClasses } from "../../model/scene.ts";
import { car, main, mk, stopSign, yieldSign } from "../helpers.ts";

describe("directions (right-hand traffic)", () => {
  it("knows right, left and opposite for each approach", () => {
    expect(rightOf("S")).toBe("E");
    expect(rightOf("E")).toBe("N");
    expect(rightOf("N")).toBe("W");
    expect(rightOf("W")).toBe("S");
    expect(leftOf("S")).toBe("W");
    expect(opposite("E")).toBe("W");
    expect(isAdjacent("S", "E")).toBe(true);
    expect(isAdjacent("S", "N")).toBe(false);
  });

  it("maps a manoeuvre to its exit side", () => {
    expect(exitOf("S", "straight")).toBe("N");
    expect(exitOf("S", "right")).toBe("E");
    expect(exitOf("S", "left")).toBe("W");
    expect(exitOf("S", "uturn")).toBe("S");
    expect(exitOf("E", "right")).toBe("N");
    expect(exitOf("E", "left")).toBe("S");
  });
});

describe("layout", () => {
  it("T rotation 0 closes the north, each 90° turns clockwise", () => {
    expect(closedSide({ type: "T", rotation: 0, lanes: {} })).toBe("N");
    expect(closedSide({ type: "T", rotation: 90, lanes: {} })).toBe("E");
    expect(closedSide({ type: "T", rotation: 270, lanes: {} })).toBe("W");
    expect(closedSide({ type: "cross", rotation: 90, lanes: {} })).toBeUndefined();
    expect(presentApproaches({ type: "T", rotation: 180, lanes: {} })).toEqual(["N", "E", "W"]);
  });

  it("gives the next free letter", () => {
    expect(nextLabel(mk([car("A", "S"), car("C", "N")]))).toBe("B");
  });
});

describe("signClasses", () => {
  it("is none without signs", () => {
    expect(signClasses(mk([])).kind).toBe("none");
  });

  it("one main sign makes its straight road main and the rest secondary", () => {
    expect(signClasses(mk([], { approaches: { S: main() } }))).toEqual({ kind: "ok", main: ["N", "S"], secondary: ["E", "W"] });
  });

  it("only yield / stop signs: unsigned approaches are main", () => {
    expect(signClasses(mk([], { approaches: { E: yieldSign, W: stopSign } }))).toEqual({ kind: "ok", main: ["N", "S"], secondary: ["E", "W"] });
  });

  it("follows a bending main road (plate 7.13)", () => {
    const s = mk([], { approaches: { S: main(["S", "E"]), E: main(["S", "E"]), N: yieldSign, W: yieldSign } });
    expect(signClasses(s)).toEqual({ kind: "ok", main: ["E", "S"], secondary: ["N", "W"] });
  });

  it("reports contradictions", () => {
    expect(signClasses(mk([], { approaches: { N: main(), E: main(), S: main(), W: main() } })).kind).toBe("problem");
    expect(signClasses(mk([], { approaches: { N: yieldSign, E: yieldSign, S: yieldSign, W: yieldSign } }))).toMatchObject({ code: "noMain" });
    expect(signClasses(mk([], { approaches: { S: main(), E: main() } }))).toMatchObject({ code: "badMainDirection" });
    expect(signClasses(mk([], { approaches: { S: main(["S", "N", "E"]) } }))).toMatchObject({ code: "badMainDirection" });
    expect(signClasses(mk([], { approaches: { S: main(), N: yieldSign } }))).toMatchObject({ code: "signConflict" });
  });
});
