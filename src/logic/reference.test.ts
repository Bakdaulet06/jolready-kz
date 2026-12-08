import { describe, expect, it } from "vitest";
import { byLetter, confusePair, prevNext, pushRecent, refPath, ruleOfDay, ruleSection, signsStudied, uniqueInOrder } from "./reference.ts";
import type { RefRule, RefSign } from "../types.ts";

const l = (ru: string) => ({ ru, kz: ru });
const sign = (id: string, extra: Partial<RefSign> = {}): RefSign => ({
  id, number: id.slice(5), name: l(id), group: "priority", meaning: l(""), howTo: [], rule: "", confuseWith: [], ...extra,
});
const rule = (id: string, practice?: string): RefRule => ({
  id, topic: "general", number: id.slice(5), title: l(id), plain: l(""), official: l(""), mistakes: [], signs: [], terms: [], practice,
});

describe("refPath", () => {
  it("routes by id prefix", () => {
    expect(refPath("sign-2.4")).toBe("/ref/signs/sign-2.4");
    expect(refPath("rule-13.9")).toBe("/ref/rules/rule-13.9");
    expect(refPath("fine-599-1")).toBe("/ref/fines/fine-599-1");
    expect(refPath("term-obgon")).toBe("/ref/terms/term-obgon");
    expect(refPath("signal-x")).toBe("/ref/signals/signal-x");
    expect(refPath("dtp-x")).toBe("/ref/dtp/dtp-x");
  });
  it("returns null for items without a screen", () => {
    expect(refPath("mark-1.1")).toBeNull();
  });
});

describe("prevNext", () => {
  const items = [{ id: "a" }, { id: "b" }, { id: "c" }];
  it("gives neighbours, none past the ends", () => {
    expect(prevNext(items, "b")).toEqual({ prev: items[0], next: items[2] });
    expect(prevNext(items, "a")).toEqual({ prev: undefined, next: items[1] });
    expect(prevNext(items, "c")).toEqual({ prev: items[1], next: undefined });
    expect(prevNext(items, "zz")).toEqual({});
  });
});

describe("uniqueInOrder", () => {
  it("keeps first-seen order", () => expect(uniqueInOrder(["b", "a", "b", "c", "a"])).toEqual(["b", "a", "c"]));
});

describe("byLetter", () => {
  it("sorts and groups by first letter", () => {
    const groups = byLetter(["Остановка", "Главная дорога", "Обгон", "уступить"], (x) => x, "ru");
    expect(groups).toEqual([
      { letter: "Г", items: ["Главная дорога"] },
      { letter: "О", items: ["Обгон", "Остановка"] },
      { letter: "У", items: ["уступить"] },
    ]);
  });
});

describe("ruleSection", () => {
  it("takes the part before the first dot", () => {
    expect(ruleSection("13.12")).toBe("13");
    expect(ruleSection("58")).toBe("58");
  });
});

describe("ruleOfDay", () => {
  const rules = [rule("rule-1"), rule("rule-2", "2.2.7"), rule("rule-3", "2.1.7")];
  it("picks a rule with practice, stable within a day and changing between days", () => {
    const a = ruleOfDay(rules, new Date(2026, 11, 9, 8));
    expect(a?.practice).toBeDefined();
    expect(ruleOfDay(rules, new Date(2026, 11, 9, 23))).toBe(a);
    expect(ruleOfDay(rules, new Date(2026, 11, 10, 8))).not.toBe(a);
  });
  it("falls back to any rule, and to undefined for none", () => {
    expect(ruleOfDay([rule("rule-1")], new Date())?.id).toBe("rule-1");
    expect(ruleOfDay([], new Date())).toBeUndefined();
  });
});

describe("confusePair", () => {
  it("finds the first sign whose look-alike exists", () => {
    const signs = [sign("sign-1", { confuseWith: ["sign-404"] }), sign("sign-2", { confuseWith: ["sign-3"] }), sign("sign-3")];
    expect(confusePair(signs)?.map((s) => s.id)).toEqual(["sign-2", "sign-3"]);
    expect(confusePair([sign("sign-1")])).toBeNull();
  });
});

describe("signsStudied", () => {
  it("counts signs whose practice step is done", () => {
    const signs = [sign("sign-1", { practice: "1.1.4" }), sign("sign-2", { practice: "2.2.3" }), sign("sign-3")];
    expect(signsStudied(signs, { "1.1.4": { done: true, correct: true, ts: 1 }, "2.2.3": { done: false, correct: null, ts: 1 } })).toBe(1);
  });
});

describe("pushRecent", () => {
  it("puts the id first, without repeats, capped", () => {
    expect(pushRecent(["a", "b", "c"], "b")).toEqual(["b", "a", "c"]);
    expect(pushRecent(["a", "b", "c", "d"], "e")).toEqual(["e", "a", "b", "c"]);
  });
});
