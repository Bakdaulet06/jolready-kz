import { describe, expect, it } from "vitest";
import { shuffleStable } from "./shuffle.ts";

describe("shuffleStable", () => {
  const items = ["a", "b", "c", "d"];

  it("is a permutation and repeats for the same seed", () => {
    const once = shuffleStable(items, "2.2.3");
    expect([...once].sort()).toEqual(items);
    expect(shuffleStable(items, "2.2.3")).toEqual(once);
  });

  it("never returns the original order for 2+ items", () => {
    for (const seed of ["1", "2", "3", "x", "2.1.4", "4.1.2"]) {
      expect(shuffleStable(items, seed)).not.toEqual(items);
      expect(shuffleStable(["a", "b"], seed)).toEqual(["b", "a"]);
    }
  });

  it("leaves short lists alone and doesn't change the input", () => {
    expect(shuffleStable(["a"], "s")).toEqual(["a"]);
    shuffleStable(items, "s");
    expect(items).toEqual(["a", "b", "c", "d"]);
  });
});
