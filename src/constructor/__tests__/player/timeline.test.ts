import { describe, expect, test } from "vitest";
import { presetById } from "../../model/presets.ts";
import { buildTimeline, lengthOf, nextStop, PED_SPEED, posesAt, stepAt, stepProgress } from "../../player/timeline.ts";
import { geometryOf, vehiclePosition, W, H } from "../../render/geometry.ts";
import type { Vehicle } from "../../model/scene.ts";
import { solve } from "../../solver/index.ts";

const preset = (id: string) => presetById(id)!.scene;
const stepsOf = (id: string) => {
  const r = solve(preset(id));
  if (!r.ok) throw new Error("preset should solve");
  return r.steps.map((s) => s.participants);
};

describe("buildTimeline", () => {
  test("steps run one after another; participants of a step set off together", () => {
    const scene = preset("mainTurn"); // [[B],[A],[C]]
    const tl = buildTimeline(scene, stepsOf("mainTurn"));
    expect(tl.steps).toHaveLength(3);
    expect(tl.steps[0].start).toBe(0);
    expect(tl.steps[1].start).toBe(tl.steps[0].end);
    expect(tl.steps[2].start).toBe(tl.steps[1].end);
    expect(tl.end).toBe(tl.steps[2].end);
    expect(tl.starts).toEqual({ B: 0, A: tl.steps[1].start, C: tl.steps[2].start });
  });

  test("participants on red are not in the timeline", () => {
    const tl = buildTimeline(preset("greenLeft"), stepsOf("greenLeft"));
    expect(tl.paths.C).toBeUndefined();
  });

  test("pedestrians walk slower, from where they stand, and stay on the far side", () => {
    const scene = preset("pedestrian");
    const tl = buildTimeline(scene, stepsOf("pedestrian"));
    expect(tl.speeds["P-E"]).toBe(PED_SPEED);
    const step = tl.steps.find((s) => tl.starts["P-E"] === s.start)!;
    expect(step.end - step.start).toBeGreaterThanOrEqual(lengthOf(tl.paths["P-E"]) / PED_SPEED - 1e-9);
  });
});

describe("posesAt", () => {
  const scene = preset("mainTurn");
  const tl = buildTimeline(scene, stepsOf("mainTurn"));
  const g = geometryOf(scene);
  const A = scene.participants.find((p) => p.id === "A") as Vehicle;

  test("before its step a vehicle stands in its waiting spot", () => {
    expect(posesAt(tl, 0).A.pos).toEqual(vehiclePosition(g, A));
  });

  test("after its step a vehicle has left the picture", () => {
    const { x, y } = posesAt(tl, tl.steps[1].end).A.pos;
    expect(x < 0 || x > W || y < 0 || y > H).toBe(true);
  });
});

describe("stepping", () => {
  const tl = buildTimeline(preset("mainTurn"), stepsOf("mainTurn"));
  const [s1, s2, s3] = tl.steps;

  test("stepAt: inside a step, and both sides of a boundary", () => {
    expect(stepAt(tl, 0, "start")).toBe(0);
    expect(stepAt(tl, (s2.start + s2.end) / 2, "start")).toBe(1);
    expect(stepAt(tl, s1.end, "end")).toBe(0); // paused right after step 1
    expect(stepAt(tl, s1.end, "start")).toBe(1); // about to play step 2
    expect(stepAt(tl, tl.end, "start")).toBe(2);
    expect(stepAt(buildTimeline(preset("mainTurn"), []), 0, "start")).toBe(-1);
  });

  test("nextStop: end of the running step, or of the next one at a boundary", () => {
    expect(nextStop(tl, 0)).toBe(s1.end);
    expect(nextStop(tl, s1.end)).toBe(s2.end);
    expect(nextStop(tl, (s3.start + s3.end) / 2)).toBe(s3.end);
    expect(nextStop(tl, tl.end)).toBe(tl.end);
  });

  test("stepProgress", () => {
    expect(stepProgress(tl, 0, 0)).toBe(0);
    expect(stepProgress(tl, s1.end, 0)).toBe(1);
    expect(stepProgress(tl, s1.end, 1)).toBe(0);
    expect(stepProgress(tl, (s2.start + s2.end) / 2, 1)).toBeCloseTo(0.5);
    expect(stepProgress(tl, 0, 9)).toBe(0);
  });
});
