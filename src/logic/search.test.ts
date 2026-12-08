import { describe, expect, it } from "vitest";
import { normalize, resultCount, searchReference } from "./search.ts";
import { reference } from "../data/index.ts";
import type { Reference } from "../types.ts";

const l = (ru: string, kz = ru) => ({ ru, kz });
const ref: Reference = {
  signs: [
    { id: "sign-2.4", number: "2.4", name: l("Уступите дорогу", "Жол беріңіз"), group: "priority", meaning: l("Пропустите"), howTo: [], rule: "", confuseWith: [] },
    { id: "sign-1.22", number: "1.22", name: l("Пешеходный переход"), group: "warning", meaning: l("Переход"), howTo: [], rule: "", confuseWith: [] },
  ],
  markings: [],
  signals: [],
  rules: [
    { id: "rule-12.4", topic: "parking", number: "12.4", title: l("Остановка"), plain: l("Нельзя"), official: l(""), mistakes: [], signs: [], terms: [] },
    { id: "rule-13.9", topic: "intersections", number: "13.9", title: l("Неравнозначные"), plain: l("Уступите всем"), official: l(""), mistakes: [], signs: [], terms: [] },
  ],
  fines: [{ id: "fine-599-1", violation: l("Неуступка"), topic: "intersections", article: "ст. 599, ч. 1", mrp: 10, relatedRule: "rule-13.9" }],
  terms: [{ id: "term-yield", term: l("Уступить дорогу"), plain: l(""), official: l(""), example: l(""), signs: [], rules: [] }],
  dtp: [],
};

describe("normalize", () => {
  it("lower-cases, maps ё to е, trims", () => expect(normalize("  Перекрёсток  ДТП ")).toBe("перекресток дтп"));
});

describe("searchReference", () => {
  it("finds text in either language and groups the hits", () => {
    const r = searchReference(ref, "уступ");
    expect(r.signs.map((s) => s.id)).toEqual(["sign-2.4"]);
    expect(r.rules.map((s) => s.id)).toEqual(["rule-13.9"]);
    expect(r.terms.map((s) => s.id)).toEqual(["term-yield"]);
    expect(searchReference(ref, "жол бер").signs.map((s) => s.id)).toEqual(["sign-2.4"]);
  });

  it("matches numbers from the start only", () => {
    const r = searchReference(ref, "2.4");
    expect(r.signs.map((s) => s.id)).toEqual(["sign-2.4"]);
    expect(r.rules).toEqual([]);
    expect(searchReference(ref, "13").rules.map((s) => s.id)).toEqual(["rule-13.9"]);
  });

  it("finds fines by article", () => {
    expect(searchReference(ref, "599").fines.map((f) => f.id)).toEqual(["fine-599-1"]);
  });

  it("returns nothing for an empty query or no match", () => {
    expect(resultCount(searchReference(ref, "   "))).toBe(0);
    expect(resultCount(searchReference(ref, "трамвай"))).toBe(0);
  });

  it("works on the real data files", () => {
    expect(searchReference(reference, "2.4").signs.some((s) => s.id === "sign-2.4")).toBe(true);
  });
});
