import { describe, expect, it } from "vitest";
import { fromLessonScene, toLessonScene } from "../../model/adapter.ts";
import { PRESETS } from "../../model/presets.ts";
import { canonical } from "../../model/scene.ts";
import { scenarios } from "../../../data/index.ts";
import { amb, car, main, mk } from "../helpers.ts";

describe("lesson scene adapter", () => {
  it("round-trips every preset the lessons can express", () => {
    const expressible = PRESETS.filter((p) => toLessonScene(p.scene) !== null).map((p) => p.id);
    expect(expressible).toEqual(expect.arrayContaining(["equal", "greenLeft", "pedestrian", "abay-dostyk"]));
    for (const p of PRESETS) {
      const lesson = toLessonScene(p.scene);
      if (lesson) expect(fromLessonScene(lesson), p.id).toEqual(canonical(p.scene));
    }
  });

  it("refuses what lessons can't draw", () => {
    expect(toLessonScene(mk([car("A", "S", "uturn"), car("B", "N")]))).toBeNull();
    expect(toLessonScene(mk([amb("A", "S"), car("B", "N")]))).toBeNull();
    expect(toLessonScene(mk([car("A", "S"), car("B", "N")], { approaches: { S: main(["S", "E"]) } }))).toBeNull();
  });

  it("reads every junction scenario from scenarios.json and is stable after a round trip", () => {
    for (const s of scenarios) {
      const c = fromLessonScene(s.scene);
      if (s.scene.layout === "straight") {
        expect(c, s.id).toBeNull();
        continue;
      }
      expect(c, s.id).not.toBeNull();
      expect(fromLessonScene(toLessonScene(c!)!), s.id).toEqual(c);
    }
  });

  it("maps a T junction's closed side to rotation", () => {
    const t = scenarios.find((s) => s.scene.layout === "T")!;
    const c = fromLessonScene({ ...t.scene, closed: "W" })!;
    expect(c.layout).toMatchObject({ type: "T", rotation: 270 });
    expect(toLessonScene(c)!.closed).toBe("W");
  });
});
