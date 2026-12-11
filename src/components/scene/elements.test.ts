import { describe, expect, it } from "vitest";
import type { Scene, SceneCar } from "../../types.ts";
import { almaty, course, scenarios } from "../../data/index.ts";
import {
  C,
  VEHICLE_SIZE,
  angleOf,
  carPosition,
  carRoute,
  courtyardRect,
  exitSide,
  heading,
  queueIndexes,
  roadFor,
  roadWidth,
  streamOf,
  stripBand,
  stripRect,
  waitingPoses,
} from "./geometry.ts";
import { drivePaths, planMotion } from "./motion.ts";
import { VEHICLE_KINDS } from "./elements/registry.ts";

/** Every scene in the lessons and the Situations list. */
function lessonScenes(): Scene[] {
  const out: Scene[] = scenarios.map((s) => s.scene);
  for (const m of course.modules)
    for (const step of [...m.lessons.flatMap((l) => l.steps), ...m.test]) {
      if (step.type === "spotViolator") out.push(step.scene);
      if (step.type === "theory") for (const c of step.cards) if (c.scene) out.push(c.scene);
    }
  return out;
}

describe("existing scenes are unchanged", () => {
  it("waiting poses equal the old carPosition + heading for every lesson scene", () => {
    const scenes = lessonScenes();
    expect(scenes.length).toBeGreaterThan(5);
    for (const scene of scenes) {
      const queues = queueIndexes(scene.cars);
      const poses = waitingPoses(scene);
      for (const car of scene.cars) {
        expect(poses[car.id].pos).toEqual(carPosition(scene, car, queues[car.id]));
        expect(poses[car.id].angle).toBe(angleOf(heading(car.from)));
      }
    }
  });

  it("streams are the approach side for plain cars", () => {
    for (const scene of lessonScenes()) for (const car of scene.cars) expect(streamOf(car)).toBe(car.from);
  });
});

const base = (cars: SceneCar[], extra: Partial<Scene> = {}): Scene => ({
  layout: "straight",
  roads: [{ id: "ew", dir: "EW", lanes: 6 }],
  signs: [],
  cars,
  ...extra,
});

describe("vehicle kinds", () => {
  it("are registered once with a body and a size", () => {
    for (const [kind, def] of Object.entries(VEHICLE_KINDS)) {
      expect(def.length).toBe(VEHICLE_SIZE[kind as keyof typeof VEHICLE_SIZE].length);
      expect(def.Body).toBeTypeOf("function");
    }
  });

  it("queues a car behind a bus by the bus's length", () => {
    const scene = base([
      { id: "bus", from: "W", turn: "straight", lane: 3, kind: "bus", label: "BRT" },
      { id: "car", from: "W", turn: "straight", lane: 3, label: "A" },
    ]);
    const p = waitingPoses(scene);
    // Heading east from the west: further back = smaller x. Gap between centres = half bus + 10 + half car.
    expect(p.bus.pos.x - p.car.pos.x).toBeCloseTo(VEHICLE_SIZE.bus.length / 2 + 10 + VEHICLE_SIZE.car.length / 2);
    expect(p.bus.pos.y).toBe(p.car.pos.y);
  });

  it("starts the drawn route at the vehicle's own front bumper", () => {
    const scene = base([{ id: "bus", from: "W", turn: "straight", lane: 3, kind: "bus", label: "BRT" }]);
    const start = waitingPoses(scene).bus.pos;
    expect(carRoute(scene, scene.cars[0], start).points[0].x).toBeCloseTo(start.x + VEHICLE_SIZE.bus.length / 2);
  });
});

describe("strips", () => {
  it("a BRT strip covers exactly its lane, on the driver's right half", () => {
    const scene = base([], { strips: [{ kind: "brtLane", at: "W", lane: 3 }] });
    const r = stripRect(scene, scene.strips![0]);
    const half = roadWidth(roadFor(scene, "W")) / 2;
    // From the west, heading east: the right-hand side is south (y > centre). Lane 3 is the outermost.
    expect(r.y).toBeCloseTo(C + half - 36);
    expect(r.height).toBeCloseTo(36);
    expect(r.width).toBeGreaterThanOrEqual(400); // whole road on a straight layout
  });

  it("puts a bike path next to the road and the sidewalk outside it", () => {
    const scene = base([], { strips: [{ kind: "bikePath", at: "W" }, { kind: "sidewalk", at: "W" }] });
    const half = roadWidth(roadFor(scene, "W")) / 2;
    const path = stripBand(scene, scene.strips![0]);
    const walk = stripBand(scene, scene.strips![1]);
    expect(path.from).toBeGreaterThan(half);
    expect(walk.from).toBeGreaterThan(path.to);
  });

  it("a scooter with a place rides in the middle of that strip, not in a lane", () => {
    const k: SceneCar = { id: "k", from: "W", turn: "straight", kind: "scooter", place: "bikePath", label: "K" };
    const scene = base([k], { strips: [{ kind: "bikePath", at: "W" }] });
    const band = stripBand(scene, scene.strips![0]);
    expect(waitingPoses(scene).k.pos.y).toBeCloseTo(C + (band.from + band.to) / 2);
    expect(streamOf(k)).toBe("W:bikePath");
  });
});

describe("courtyards", () => {
  const yard = { id: "y", at: "W" as const, along: -70 };
  const scene = (turn: "left" | "right") =>
    base([{ id: "A", from: "W", turn, lane: 1, courtyard: "y", label: "A" }], { roads: [{ id: "ew", dir: "EW", lanes: 4 }], courtyards: [yard] });

  it("the car waits in the driveway, off the road, facing the road", () => {
    const s = scene("right");
    const p = waitingPoses(s).A;
    const half = roadWidth(roadFor(s, "W")) / 2;
    const r = courtyardRect(s, yard);
    expect(p.pos.y).toBeGreaterThan(C + half); // south of the road
    expect(p.pos.x).toBeGreaterThan(r.x);
    expect(p.pos.x).toBeLessThan(r.x + r.width);
    expect(p.angle).toBe(0); // pointing north, into the road
  });

  it("right joins the traffic from `at`, left crosses to the other direction", () => {
    const right = scene("right");
    const left = scene("left");
    expect(exitSide(carRoute(right, right.cars[0], waitingPoses(right).A.pos).endHeading)).toBe("E");
    expect(exitSide(carRoute(left, left.cars[0], waitingPoses(left).A.pos).endHeading)).toBe("W");
  });

  it("a courtyard car is its own stream, so it can meet the traffic it joins", () => {
    const s = base(
      [
        { id: "A", from: "W", turn: "right", lane: 2, courtyard: "y", label: "A", isPlayer: true },
        { id: "B", from: "W", turn: "straight", lane: 2, label: "B" },
      ],
      { roads: [{ id: "ew", dir: "EW", lanes: 4 }], courtyards: [yard] },
    );
    expect(streamOf(s.cars[0])).not.toBe(streamOf(s.cars[1]));
    const plan = planMotion({ scene: s } as never, { type: "stopgo", action: "go" }, false);
    expect(plan.hit?.ids.sort()).toEqual(["A", "B"]);
  });
});

describe("Almaty sample scenes", () => {
  it("every scene has a waiting pose and a path for every vehicle", () => {
    for (const s of almaty.scenarios) {
      const poses = waitingPoses(s.scene);
      const paths = drivePaths(s.scene);
      for (const car of s.scene.cars) {
        expect(poses[car.id], `${s.id} ${car.id}`).toBeDefined();
        expect(paths[car.id].length, `${s.id} ${car.id}`).toBeGreaterThan(1);
        for (const p of paths[car.id]) expect(Number.isFinite(p.x) && Number.isFinite(p.y), `${s.id} ${car.id}`).toBe(true);
      }
    }
  });
});
