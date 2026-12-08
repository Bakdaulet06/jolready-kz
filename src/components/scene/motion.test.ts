import { describe, expect, it } from "vitest";
import type { Scenario, ScenarioAnswer } from "../../types.ts";
import scenariosJson from "../../data/scenarios.json";
import { planMotion, planSingleCar, poseAlong, posesAt } from "./motion.ts";

const scenarios = scenariosJson as Scenario[];
const byId = (id: string) => scenarios.find((s) => s.id === id)!;

/** Closest approach of two cars from different sides over the whole plan. */
function closest(s: Scenario, given: ScenarioAnswer, correct: boolean): number {
  const plan = planMotion(s, given, correct);
  let min = Infinity;
  for (let t = 0; t <= plan.end; t += 1 / 60) {
    const p = posesAt(plan, t);
    for (const a of s.scene.cars)
      for (const b of s.scene.cars)
        if (a.id < b.id && a.from !== b.from) min = Math.min(min, Math.hypot(p[a.id].pos.x - p[b.id].pos.x, p[a.id].pos.y - p[b.id].pos.y));
  }
  return min;
}

describe("poseAlong", () => {
  const pts = [{ x: 0, y: 100 }, { x: 0, y: 0 }, { x: 100, y: 0 }];
  it("walks the polyline and faces the direction of travel", () => {
    expect(poseAlong(pts, 50)).toEqual({ pos: { x: 0, y: 50 }, angle: 0 });
    const turned = poseAlong(pts, 150);
    expect(turned.pos).toEqual({ x: 50, y: 0 });
    expect(turned.angle).toBe(90);
  });
  it("clamps to the ends", () => {
    expect(poseAlong(pts, -10).pos).toEqual({ x: 0, y: 100 });
    expect(poseAlong(pts, 999).pos).toEqual({ x: 100, y: 0 });
  });
});

describe("planMotion", () => {
  const orderScenarios = scenarios.filter((s) => s.answer.type === "order");

  it("plays the right order without cars meeting", () => {
    for (const s of orderScenarios) {
      const answer = s.answer as Extract<ScenarioAnswer, { type: "order" }>;
      const plan = planMotion(s, answer, true);
      expect(plan.hit).toBeUndefined();
      expect(Object.keys(plan.starts)).toEqual(answer.order);
      expect(closest(s, answer, true), s.id).toBeGreaterThan(30);
    }
  });

  it("stops at the collision when the order is wrong", () => {
    const s = byId("almaty-abay-dostyk");
    const plan = planMotion(s, { type: "order", order: ["A", "B"] }, false);
    expect(plan.hit?.ids.sort()).toEqual(["A", "B"]);
    expect(plan.end).toBe(plan.hit?.t);
    const at = posesAt(plan, plan.end).A.pos;
    expect(at.x > 0 && at.x < 400 && at.y > 0 && at.y < 400).toBe(true);
  });

  it("finds a conflict for every wrong order in the sample data", () => {
    for (const s of orderScenarios) {
      const right = (s.answer as Extract<ScenarioAnswer, { type: "order" }>).order;
      const wrong = [...right].reverse();
      expect(planMotion(s, { type: "order", order: wrong }, false).hit, s.id).toBeDefined();
    }
  });

  it("stop: only the other cars drive; go: the player drives too", () => {
    const s = byId("almaty-tole-bi-zheltoksan");
    const player = s.scene.cars.find((c) => c.isPlayer)!.id;
    expect(planMotion(s, { type: "stopgo", action: "stop" }, true).starts[player]).toBeUndefined();
    expect(planMotion(s, { type: "stopgo", action: "go" }, false).starts[player]).toBeDefined();
  });

  it("a wrong go drives into the cross traffic", () => {
    const plan = planMotion(byId("almaty-tole-bi-zheltoksan"), { type: "stopgo", action: "go" }, false);
    expect(plan.hit?.ids.sort()).toEqual(["A", "B"]);
    const at = posesAt(plan, plan.end).A.pos;
    expect(at.x > 0 && at.x < 400 && at.y > 0 && at.y < 400).toBe(true); // they meet where you can see it
  });

  it("the neighbour stopped beside you stays put", () => {
    const plan = planMotion(byId("s3-zebra"), { type: "stopgo", action: "go" }, false);
    expect(Object.keys(plan.starts)).toEqual(["A"]);
    expect(plan.hit).toBeUndefined();
  });

  it("lane answers have no driving, just the flash", () => {
    const plan = planMotion(byId("s2-left-lane"), { type: "lane", laneId: "l2" }, false);
    expect(plan.starts).toEqual({});
    expect(plan.end).toBe(0);
  });
});

describe("planSingleCar", () => {
  it("drives only the named car, off the picture", () => {
    const scene = byId("s1-main-road").scene;
    const plan = planSingleCar(scene, "B");
    expect(Object.keys(plan.starts)).toEqual(["B"]);
    expect(plan.end).toBeGreaterThan(0);
    const end = posesAt(plan, plan.end);
    const start = posesAt(plan, 0);
    expect(end.A).toEqual(start.A);
    const { x, y } = end.B.pos;
    expect(x < 0 || x > 400 || y < 0 || y > 400).toBe(true);
  });

  it("does nothing for an unknown car", () => {
    expect(planSingleCar(byId("s1-main-road").scene, "Z").end).toBe(0);
  });
});
