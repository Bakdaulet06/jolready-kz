import { describe, expect, it } from "vitest";
import { almaty } from "../../data/index.ts";
import type { Action, OutcomeAnimation, Scene } from "../../types.ts";
import { carLength, pedestrianId, pedestrianSpot } from "./geometry.ts";
import { planOutcome, posesAt } from "./motion.ts";

const cases = almaty.scenarios.flatMap((s) =>
  (Object.entries(s.outcomes) as [Action, { animation?: OutcomeAnimation }][])
    .filter(([, o]) => o.animation)
    .map(([action, o]) => ({ s, action, animation: o.animation as OutcomeAnimation })),
);

/** Smallest gap between the player and anyone else while the plan plays (centre distance minus half lengths). */
function closest(scene: Scene, plan: ReturnType<typeof planOutcome>, me: string): number {
  const len = (id: string) => {
    const car = scene.cars.find((c) => c.id === id);
    return car ? carLength(car) : 20;
  };
  const start = posesAt(plan, 0);
  let best = Infinity;
  for (let t = 0; t <= plan.end; t += 1 / 30) {
    const poses = posesAt(plan, t);
    const p = poses[me].pos;
    if (p.x < 0 || p.x > 400 || p.y < 0 || p.y > 400) continue;
    for (const id of Object.keys(poses)) {
      if (id === me) continue;
      const d0 = Math.hypot(start[me].pos.x - start[id].pos.x, start[me].pos.y - start[id].pos.y);
      if (d0 < 60) continue; // neighbours waiting side by side
      const d = Math.hypot(p.x - poses[id].pos.x, p.y - poses[id].pos.y) - (len(me) + len(id)) / 2;
      best = Math.min(best, d);
    }
  }
  return best;
}

describe("planOutcome on the Almaty data", () => {
  it.each(cases.map((c) => [c.s.id, c.action, c.animation, c] as const))("%s · %s → %s", (_id, action, animation, { s }) => {
    const plan = planOutcome(s, action, animation);
    const me = s.scene.cars.find((c) => c.isPlayer)!.id;
    if (animation === "safe") {
      expect(plan.hit).toBeUndefined();
      expect(closest(s.scene, plan, me)).toBeGreaterThan(-5);
    } else {
      expect(plan.hit?.ids[0]).toBe(me);
    }
  });
});

describe("planOutcome details", () => {
  const byId = (id: string) => almaty.scenarios.find((s) => s.id === id)!;

  it("a waiting player sets off after the others when safe; proceeding sets off at once", () => {
    const s = byId("alm-a10-right-hand");
    expect(planOutcome(s, "yield", "safe").starts.A).toBeGreaterThan(0);
    expect(planOutcome(s, "proceed", "safe").starts.A).toBe(0);
  });

  it("changeLane ends in the target lane", () => {
    const s = byId("alm-a1-blocked-lane");
    const plan = planOutcome(s, "changeLane", "safe");
    const path = plan.paths.A;
    const last = path[path.length - 1];
    const lane2Car = s.scene.cars.find((c) => c.lane === 2)!.id;
    expect(Math.abs(last.x - plan.paths[lane2Car][0].x)).toBeLessThan(1);
  });

  it("the pedestrian in the player's way walks; the plan can stop where the car meets them", () => {
    const s = byId("alm-a9-pedestrian-right-turn");
    const side = s.scene.crosswalks![0].at;
    const ped = pedestrianId(side);
    const safe = planOutcome(s, "yield", "safe");
    expect(safe.paths[ped][0]).toEqual(pedestrianSpot(s.scene, side));
    expect(safe.starts[ped]).toBe(0);
    expect(planOutcome(s, "proceed", "collision").hit?.ids).toEqual(["A", ped]);
  });

  it("pressing on behind a scooter overtakes it and meets the oncoming car", () => {
    const s = byId("alm-a7-overtake-scooter");
    expect(planOutcome(s, "proceed", "collision").hit?.ids).toEqual(["A", "B"]);
    // Braking instead: the player follows the scooter at its pace, never catching it up.
    const brake = planOutcome(s, "brake", "safe");
    expect(brake.speeds?.A).toBe(brake.speeds?.K);
    expect(brake.starts.A).toBeGreaterThan(brake.starts.K);
  });

  it("the player meets the bus in the BRT lane when turning across it", () => {
    expect(planOutcome(byId("alm-a4-brt-right-turn"), "proceed", "collision").hit?.ids).toEqual(["A", "B"]);
  });

  it("no player → nothing moves", () => {
    const s = byId("alm-a10-right-hand");
    const scene = { ...s.scene, cars: s.scene.cars.map((c) => ({ ...c, isPlayer: false })) };
    expect(planOutcome({ scene }, "proceed", "collision")).toMatchObject({ starts: {}, end: 0 });
  });
});
