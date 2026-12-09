import { describe, expect, it } from "vitest";
import { chordsCross, conflicts } from "../../solver/conflicts.ts";
import type { Approach, Maneuver } from "../../model/scene.ts";
import { car, ped } from "../helpers.ts";

const c = (from: Approach, m: Maneuver, id = "X") => car(id, from, m);

describe("chordsCross", () => {
  it("is true only for strictly interleaving chords", () => {
    expect(chordsCross([4, 1], [6, 3])).toBe(true);
    expect(chordsCross([2, 7], [6, 3])).toBe(false); // both inside
    expect(chordsCross([4, 3], [0, 5])).toBe(false); // both outside
    expect(chordsCross([4, 7], [2, 7])).toBe(false); // shared endpoint
  });
});

describe("vehicle conflicts (right-hand traffic)", () => {
  const table: [string, Approach, Maneuver, Approach, Maneuver, boolean][] = [
    ["crossing straights", "S", "straight", "E", "straight", true],
    ["opposite straights", "S", "straight", "N", "straight", false],
    ["left vs oncoming straight", "S", "left", "N", "straight", true],
    ["left vs oncoming right (same exit)", "S", "left", "N", "right", true],
    ["two opposite lefts", "S", "left", "N", "left", false],
    ["right vs crossing straight from the right", "S", "right", "E", "straight", false],
    ["right vs straight from the left (merge)", "S", "right", "W", "straight", true],
    ["two rights", "S", "right", "N", "right", false],
    ["right vs left from the right", "S", "right", "E", "left", false],
    ["left vs straight from the left", "S", "left", "W", "straight", true],
    ["U-turn vs oncoming straight", "S", "uturn", "N", "straight", true],
    ["U-turn vs oncoming right", "S", "uturn", "N", "right", true],
    ["U-turn vs right from the right (merge on own side)", "S", "uturn", "E", "right", false],
    ["U-turn vs left from the right (merge on own side)", "S", "uturn", "E", "left", true],
    ["same approach", "S", "straight", "S", "right", false],
  ];

  it.each(table)("%s", (_name, fa, ma, fb, mb, expected) => {
    expect(conflicts(c(fa, ma, "A"), c(fb, mb, "B"))).toBe(expected);
    expect(conflicts(c(fb, mb, "B"), c(fa, ma, "A"))).toBe(expected);
  });
});

describe("pedestrian conflicts", () => {
  it("a pedestrian blocks vehicles entering or leaving through their crosswalk", () => {
    expect(conflicts(ped("P", "E"), c("S", "right"))).toBe(true); // turns onto it
    expect(conflicts(ped("P", "E"), c("E", "straight"))).toBe(true); // drives over it on the way in
    expect(conflicts(ped("P", "E"), c("W", "straight"))).toBe(true); // drives over it on the way out
    expect(conflicts(ped("P", "E"), c("N", "straight"))).toBe(false);
    expect(conflicts(ped("P", "E"), ped("Q", "E"))).toBe(false);
  });
});
