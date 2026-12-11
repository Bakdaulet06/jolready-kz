import { describe, expect, it } from "vitest";
import { validate, type ProblemCode } from "../../model/validate.ts";
import { PRESETS } from "../../model/presets.ts";
import type { ConstructorScene } from "../../model/scene.ts";
import { car, crosswalk, light, main, mk, ped, yieldSign } from "../helpers.ts";

const codes = (s: ConstructorScene) => validate(s).map((p) => p.code);

describe("validate", () => {
  it.each(PRESETS.map((p) => [p.id, p.scene] as const))("preset %s is clean", (_id, scene) => {
    expect(validate(scene)).toEqual([]);
  });

  const cases: [ProblemCode, ConstructorScene][] = [
    ["duplicateId", mk([car("A", "S"), car("A", "N")])],
    ["badLabel", mk([car("A|B", "S"), car("C", "N")])],
    ["sameLane", mk([car("A", "S"), car("B", "S"), car("C", "N")])],
    ["laneOutOfRange", mk([car("A", "S", "straight", 2), car("B", "N")])],
    ["wrongLane", mk([car("A", "S", "left", 2), car("B", "N")], { layout: { lanes: { S: 2 } } })],
    ["wrongLane", mk([car("A", "S", "right", 1), car("B", "N")], { layout: { lanes: { S: 2 } } })],
    ["closedSide", mk([car("A", "S"), car("B", "E")], { layout: { type: "T", rotation: 0 } })],
    ["closedSide", mk([car("A", "N", "left"), car("B", "E")], { layout: { type: "T", rotation: 0 } })],
    ["partialLights", mk([car("A", "S"), car("B", "E")], { approaches: { S: light("green"), N: light("green") } })],
    ["crossingGreens", mk([car("A", "S"), car("B", "E")], { approaches: { N: light("green"), S: light("green"), E: light("green"), W: light("red") } })],
    ["allMain", mk([car("A", "S"), car("B", "E")], { approaches: { N: main(), E: main(), S: main(), W: main() } })],
    ["noMain", mk([car("A", "S"), car("B", "E")], { approaches: { N: yieldSign, E: yieldSign, S: yieldSign, W: yieldSign } })],
    ["badMainDirection", mk([car("A", "S"), car("B", "E")], { approaches: { S: main(["N", "E"]) } })],
    ["signConflict", mk([car("A", "S"), car("B", "E")], { approaches: { S: main(), N: yieldSign } })],
    ["noCrosswalk", mk([car("A", "S"), car("B", "E"), ped("P", "W")])],
    ["tooFewVehicles", mk([car("A", "S"), ped("P", "S")], { approaches: { S: crosswalk } })],
    ["manyMe", mk([car("A", "S", "straight", 1, true), car("B", "E", "straight", 1, true)])],
  ];

  it.each(cases)("reports %s", (code, scene) => {
    const problems = validate(scene);
    expect(problems.map((p) => p.code)).toContain(code);
    for (const p of problems) {
      expect(p.message.ru).not.toBe("");
      expect(p.message.kz).not.toBe("");
      expect(p.hint.ru).not.toBe("");
    }
  });

  it("highlights the participants involved", () => {
    const problem = validate(mk([car("A", "S"), car("B", "S"), car("C", "N")])).find((p) => p.code === "sameLane");
    expect(problem?.highlight).toEqual(["A", "B"]);
  });

  it("ignores signs when there are lights", () => {
    const lights = { N: light("green"), S: light("green"), E: light("red"), W: light("red") };
    expect(codes(mk([car("A", "S"), car("B", "E")], { approaches: lights }))).toEqual([]);
  });
});
