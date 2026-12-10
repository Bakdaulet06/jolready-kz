import { describe, expect, it } from "vitest";
import { validateContent, type ContentBundle } from "./validateContent.ts";
import { almaty, course, reference, scenarios } from "../data/index.ts";
import type { AlmatyContent } from "../types.ts";

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const bundle = (): ContentBundle => clone({ course, scenarios, ref: reference, almaty });
const errors = (b: ContentBundle) => validateContent(b).filter((i) => i.level === "error");
const warnings = (b: ContentBundle) => validateContent(b).filter((i) => i.level === "warning");
const alm = (b: ContentBundle) => b.almaty as unknown as AlmatyContent;

describe("validateContent", () => {
  it("accepts the sample content without errors", () => {
    expect(errors(bundle())).toEqual([]);
  });

  it("reports a broken fine link with the item id", () => {
    const b = bundle();
    (b.ref as { signs: { fineId?: string }[] }).signs[0].fineId = "fine-nope";
    const found = errors(b);
    expect(found).toHaveLength(1);
    expect(found[0].where).toContain("sign-");
    expect(found[0].message).toContain("fine-nope");
  });

  it("reports a practice link to a step that doesn't exist", () => {
    const b = bundle();
    (b.ref as { rules: { practice?: string }[] }).rules[0].practice = "9.9.9";
    expect(errors(b).some((i) => i.message.includes("9.9.9"))).toBe(true);
  });

  it("reports a missing Kazakh text and a lesson that doesn't start with theory", () => {
    const b = bundle();
    const c = b.course as typeof course;
    (c.modules[0].title as { kz?: string }).kz = undefined;
    c.modules[1].lessons[0].steps.reverse();
    const found = errors(b).map((i) => i.message).join("\n");
    expect(found).toMatch(/kz/);
    expect(found).toMatch(/theory/);
  });
});

describe("validateContent — Almaty", () => {
  it("has 20 scenarios, 10 per form, with the same category balance", () => {
    const count = (set: string, cat?: string) => almaty.scenarios.filter((s) => s.set === set && (!cat || s.category === cat)).length;
    expect(almaty.scenarios).toHaveLength(20);
    expect(count("A")).toBe(10);
    expect(count("B")).toBe(10);
    for (const cat of ["maneuvers", "brtOneWay", "scooters2026", "intersections"]) expect(count("A", cat)).toBe(count("B", cat));
    expect(warnings(bundle()).some((w) => w.message.includes("balance"))).toBe(false);
  });

  it("only warns about the demo hotspots", () => {
    const w = warnings(bundle()).filter((i) => i.where.startsWith("almaty/"));
    expect(w.length).toBe(almaty.hotspots.filter((h) => h.demo).length);
    expect(w.every((i) => i.message.includes("ДЕМО"))).toBe(true);
  });

  it("uses only the verified numbers for the real (non-demo) hotspots and city cards", () => {
    const real = almaty.hotspots.filter((h) => !h.demo).map((h) => [h.id, h.stats.accidents, h.stats.deaths, h.stats.injured]);
    expect(real).toEqual([
      ["hotspot-tole-bi", 118, 1, 123],
      ["hotspot-al-farabi", 82, 4, 93],
    ]);
    expect(almaty.cityStats.map((s) => s.value).slice(0, 3)).toEqual(["5 682", "49", "6 427"]);
  });

  it("requires a source on every statistic (Facts rule)", () => {
    const b = bundle();
    delete (alm(b).cityStats[0] as { source?: unknown }).source;
    (alm(b).hotspots[0].stats.source as { date?: string }).date = undefined;
    const found = errors(b);
    expect(found.some((i) => i.where.includes("city-accidents-2026") && i.message.includes("source"))).toBe(true);
    expect(found.some((i) => i.where.includes("hotspot-tole-bi") && i.message.includes("date"))).toBe(true);
  });

  it("reports an unknown ruleId, a correct answer that isn't offered, and a bad hotspot link", () => {
    const b = bundle();
    const s = alm(b).scenarios[0];
    s.ruleId = "rule-nope";
    s.correct = "wait";
    alm(b).hotspots[0].scenarioIds.push("alm-nope");
    const found = errors(b).map((i) => `${i.where}: ${i.message}`).join("\n");
    expect(found).toContain("rule-nope");
    expect(found).toMatch(/correct "wait" is not one of the actions/);
    expect(found).toContain("alm-nope");
  });

  it("checks strips, courtyards, scooter places and changeLaneTo", () => {
    const b = bundle();
    const s = alm(b).scenarios.find((x) => x.id === "alm-a4-brt-right-turn")!;
    s.scene.strips![0].lane = 5;
    s.changeLaneTo = 9;
    const yard = alm(b).scenarios.find((x) => x.id === "alm-a3-courtyard-exit")!;
    yard.scene.cars[0].courtyard = "nope";
    const k = alm(b).scenarios.find((x) => x.id === "alm-b6-bike-path-right-turn")!;
    k.scene.cars[1].kind = "car";
    const found = errors(b).map((i) => i.message).join("\n");
    expect(found).toMatch(/strip 1: lane 5 does not exist/);
    expect(found).toMatch(/changeLaneTo 9/);
    expect(found).toMatch(/courtyard "nope"/);
    expect(found).toMatch(/"place" is only for kind "scooter"/);
  });

  it("warns when the two forms are not balanced", () => {
    const b = bundle();
    alm(b).scenarios.find((x) => x.set === "B" && x.category === "maneuvers")!.category = "intersections";
    expect(warnings(b).some((w) => w.message.includes("same category balance"))).toBe(true);
  });

  it("needs at least one allowed zone in a scooter task", () => {
    const b = bundle();
    for (const z of alm(b).scooterTasks[1].zones) z.allowed = false;
    expect(errors(b).some((i) => i.where.includes("scooter-task-2") && i.message.includes("allowed"))).toBe(true);
  });
});
