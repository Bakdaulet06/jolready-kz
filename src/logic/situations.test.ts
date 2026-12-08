import { describe, expect, it } from "vitest";
import { situationList } from "./situations.ts";
import { course, scenarios } from "../data/index.ts";
import type { Course, Scenario } from "../types.ts";

const l = (ru: string) => ({ ru, kz: ru });
const scenario = (id: string) => ({ id, title: l(id) }) as Scenario;

const small: Course = {
  modules: [
    {
      id: "1", number: 1, title: l("M"), test: [{ id: "1.test.1", type: "scenario", scenarioId: "s-test" }],
      lessons: [
        {
          id: "1.1", number: "1.1", title: l("L"),
          steps: [
            { id: "1.1.1", type: "theory", title: l("T"), cards: [], keyPoints: [], rules: [] },
            { id: "1.1.2", type: "spotViolator", prompt: l("Кто?"), scene: { layout: "cross", roads: [], signs: [], cars: [] }, violator: "a", explanation: l(""), rule: "" },
            { id: "1.1.3", type: "scenario", scenarioId: "s1" },
          ],
        },
      ],
    },
  ],
};

describe("situationList", () => {
  it("lists lesson scene steps with position and final flag; test steps are left out", () => {
    const { items, upcoming } = situationList(small, [scenario("s1"), scenario("s2"), scenario("s-test")]);
    expect(items.map((x) => [x.step.id, x.position, x.final, x.scenario?.id])).toEqual([
      ["1.1.2", 2, false, undefined],
      ["1.1.3", 3, true, "s1"],
    ]);
    expect(upcoming.map((s) => s.id)).toEqual(["s2", "s-test"]);
  });

  it("finds the scene steps of the sample course", () => {
    const { items } = situationList(course, scenarios);
    expect(items.length).toBeGreaterThan(0);
    expect(items.every((x) => x.step.type !== "scenario" || x.scenario)).toBe(true);
  });
});
