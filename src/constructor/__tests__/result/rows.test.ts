import { describe, expect, test } from "vitest";
import { presetById } from "../../model/presets.ts";
import { badgesOf, chipsOf, explainingReasons, highlightOf, junctionSummary, orderChanges, participantCount, resultRows } from "../../result/rows.ts";
import { solve } from "../../solver/index.ts";
import type { Reason } from "../../solver/types.ts";
import { car, light, main, mk, yieldSign } from "../helpers.ts";

const preset = (id: string) => presetById(id)!.scene;

describe("resultRows", () => {
  test("«Главная поворачивает»: one row per step, the yielder explained by why it yields", () => {
    const scene = preset("mainTurn");
    const rows = resultRows(scene, solve(scene));
    expect(rows.map((r) => r.participants.map((p) => p.id))).toEqual([["B"], ["A"], ["C"]]);
    expect(rows.map((r) => r.step)).toEqual([1, 2, 3]);
    // A yields to B (right-hand rule on the main road) — not «A goes before C».
    expect(rows[1].texts.every((t) => t.ru.startsWith("A и B оба на главной"))).toBe(true);
    expect(rows[1].participants[0].isMe).toBe(true);
    // C on the secondary road yields: its sign 2.4 and the rule point are cited.
    expect(rows[2].chips.map((c) => c.kind)).toContain("sign");
    expect(rows[2].chips.find((c) => c.kind === "sign")?.to).toBe("/ref/signs/sign-2.4");
  });

  test("participants on red go into a final «waiting» row", () => {
    const scene = preset("greenLeft");
    const rows = resultRows(scene, solve(scene));
    const last = rows[rows.length - 1];
    expect(last.kind).toBe("waiting");
    expect(last.participants.map((p) => p.id)).toEqual(["C"]);
    expect(last.texts[0].ru).toContain("запрещающий");
  });

  test("identical texts in one step are shown once", () => {
    const scene = mk([car("A", "S"), car("B", "N")]);
    const rows = resultRows(scene, solve(scene));
    expect(rows).toHaveLength(1);
    expect(rows[0].participants).toHaveLength(2);
    expect(rows[0].texts).toHaveLength(2); // «A ни с кем…», «B ни с кем…»
    expect(rows[0].chips).toEqual([]);
  });

  test("no rows for a result that isn't ok", () => {
    const scene = mk([car("A", "S")]);
    expect(resultRows(scene, solve(scene))).toEqual([]);
  });
});

describe("explainingReasons", () => {
  const r = (role: Reason["role"], ru: string): Reason => ({ ruleId: "x", role, text: { ru, kz: ru } });
  test("yields beats goes beats free", () => {
    expect(explainingReasons([r("goes", "g"), r("yields", "y")]).map((x) => x.text.ru)).toEqual(["y"]);
    expect(explainingReasons([r("goes", "g1"), r("goes", "g2")]).map((x) => x.text.ru)).toEqual(["g1", "g2"]);
    expect(explainingReasons([r("free", "f")]).map((x) => x.text.ru)).toEqual(["f"]);
    expect(explainingReasons([])).toEqual([]);
  });
});

describe("chipsOf", () => {
  test("signs first, duplicates dropped, no link without a ref id", () => {
    const chips = chipsOf([
      { rule: "п. 13.9", refId: "rule-13.9", signRefId: "sign-2.4" },
      { rule: "п. 13.9", refId: "rule-13.9", signRefId: "sign-2.4" },
      { rule: "п. 3.2" },
    ]);
    expect(chips).toEqual([
      { kind: "sign", text: "2.4", to: "/ref/signs/sign-2.4", sample: undefined },
      { kind: "rule", text: "п. 13.9", to: "/ref/rules/rule-13.9", sample: undefined },
      { kind: "rule", text: "п. 3.2", to: undefined, sample: undefined },
    ]);
  });
});

describe("badges, highlights, counts", () => {
  test("badges are step numbers; waiting participants get none", () => {
    const scene = preset("greenLeft");
    const result = solve(scene);
    const badges = badgesOf(result);
    expect(badges.C).toBeUndefined();
    expect(Object.values(badges).every((n) => n >= 1)).toBe(true);
    expect(participantCount(result)).toBe(3);
  });

  test("deadlock highlights the cycle", () => {
    const scene = mk([car("A", "S"), car("B", "E"), car("C", "N"), car("D", "W")]);
    const result = solve(scene);
    expect(result.ok).toBe(false);
    expect(highlightOf(result).sort()).toEqual(["A", "B", "C", "D"]);
    expect(badgesOf(result)).toEqual({});
  });

  test("invalid highlights every problem's items once", () => {
    const scene = mk([car("A", "S"), car("B", "S")]);
    const result = solve(scene);
    expect(result.ok).toBe(false);
    const h = highlightOf(result);
    expect(new Set(h).size).toBe(h.length);
    expect(h).toEqual(expect.arrayContaining(["A", "B"]));
  });
});

describe("orderChanges", () => {
  test("the design's «Пересчёт»: a 2.1 sign for A swaps A and B", () => {
    const before = solve(mk([car("A", "S"), car("B", "E")]));
    const after = solve(mk([car("A", "S"), car("B", "E")], { approaches: { S: main() } }));
    expect(badgesOf(before)).toEqual({ B: 1, A: 2 });
    expect(orderChanges(before, after)).toEqual({ A: 2, B: 1 });
  });

  test("a new participant counts as changed, with no previous step", () => {
    const before = solve(mk([car("A", "S"), car("B", "N")]));
    const after = solve(mk([car("A", "S"), car("B", "N"), car("C", "W", "right")]));
    expect(orderChanges(before, after).C).toBeNull();
    expect("A" in orderChanges(before, after)).toBe(false); // A's step didn't move
  });

  test("nothing when the order stays or a side isn't solved", () => {
    const s = mk([car("A", "S"), car("B", "E")]);
    expect(orderChanges(solve(s), solve(s))).toEqual({});
    expect(orderChanges(solve(mk([car("A", "S")])), solve(s))).toEqual({});
  });
});

describe("junctionSummary", () => {
  test("lights, main road, equal", () => {
    expect(junctionSummary(mk([], { approaches: { N: light("green"), S: light("green"), E: light("red"), W: light("red") } })).kind).toBe("lights");
    expect(junctionSummary(mk([], { approaches: { E: main(), W: main(), S: yieldSign, N: yieldSign } }))).toEqual({ kind: "main", main: expect.arrayContaining(["E", "W"]) });
    expect(junctionSummary(mk([])).kind).toBe("equal");
  });
});
