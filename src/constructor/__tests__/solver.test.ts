// Runs every fixture in ./fixtures. The content team can add a case by dropping a JSON file there:
//   { "name": "...", "scene": ConstructorScene, "expected": [["B"], ["A", "C"]] | { "kind": "deadlock" | "invalid" | "unsupported" },
//     "waiting": ["D"] /* optional: participants that stay on red */ }
// Order inside one step doesn't matter.
import { describe, expect, it } from "vitest";
import { solve } from "../solver/index.ts";
import { PRESETS } from "../model/presets.ts";
import type { ConstructorScene } from "../model/scene.ts";

type Fixture = {
  name: string;
  scene: ConstructorScene;
  expected: string[][] | { kind: "deadlock" | "invalid" | "unsupported" };
  waiting?: string[];
};

const files = import.meta.glob<Fixture>("./fixtures/*.json", { eager: true, import: "default" });
const fixtures = Object.entries(files).map(([path, f]) => [path.replace("./fixtures/", ""), f] as const);

const sorted = (steps: string[][]) => steps.map((s) => [...s].sort());

describe("solver fixtures", () => {
  it("finds the fixtures", () => {
    expect(fixtures.length).toBeGreaterThanOrEqual(20);
  });

  it.each(fixtures)("%s", (_file, f) => {
    expect(typeof f.name, "fixture needs a name").toBe("string");
    expect(f.scene?.version, "fixture needs a scene with version 1").toBe(1);
    const result = solve(f.scene);
    if (Array.isArray(f.expected)) {
      if (!result.ok) throw new Error(`expected steps, got ${result.kind}: ${JSON.stringify(result, null, 1).slice(0, 600)}`);
      expect(sorted(result.steps.map((s) => s.participants))).toEqual(sorted(f.expected));
      expect(result.waiting.map((w) => w.id).sort()).toEqual([...(f.waiting ?? [])].sort());
    } else {
      expect(result.ok ? "ok" : result.kind).toBe(f.expected.kind);
    }
  });
});

describe("solve()", () => {
  const expectedPresets: Record<string, string[][]> = {
    equal: [["B"], ["A"]],
    mainTurn: [["B"], ["A"], ["C"]],
    greenLeft: [["B"], ["A"]],
    emergency: [["B", "C"], ["A"]],
    pedestrian: [["B", "P-E"], ["A"]],
    "abay-dostyk": [["B", "P-W"], ["C"], ["A"]],
  };

  it.each(PRESETS.map((p) => [p.id, p.scene] as const))("solves preset %s", (id, scene) => {
    const r = solve(scene);
    if (!r.ok) throw new Error(r.kind);
    expect(sorted(r.steps.map((s) => s.participants))).toEqual(sorted(expectedPresets[id]));
  });

  it("gives every moving participant at least one reason, with a citation unless it's free", () => {
    for (const p of PRESETS) {
      const r = solve(p.scene);
      if (!r.ok) throw new Error(r.kind);
      for (const step of r.steps) {
        for (const id of step.participants) {
          const reasons = step.reasons[id];
          expect(reasons.length).toBeGreaterThan(0);
          for (const reason of reasons) {
            expect(reason.text.ru).not.toBe("");
            expect(reason.text.kz).not.toBe("");
            if (reason.role !== "free") expect(reason.citation?.rule).toMatch(/п\. /);
          }
        }
      }
    }
  });

  it("explains both sides of a decision", () => {
    const r = solve(PRESETS.find((p) => p.id === "equal")!.scene);
    if (!r.ok) throw new Error(r.kind);
    const [first, second] = r.steps;
    expect(first.reasons.B[0]).toMatchObject({ ruleId: "equal-right-hand", role: "goes", other: "A" });
    expect(second.reasons.A[0]).toMatchObject({ ruleId: "equal-right-hand", role: "yields", other: "B" });
  });

  it("reports the deadlock cycle with the right-hand message", () => {
    const f = fixtures.find(([file]) => file.startsWith("24-"))![1];
    const r = solve(f.scene);
    if (r.ok || r.kind !== "deadlock") throw new Error("expected deadlock");
    expect([...r.cycle].sort()).toEqual(["A", "B", "C", "D"]);
    expect(r.title.ru).toContain("помеха справа");
  });

  it("returns calm validation problems with highlights", () => {
    const f = fixtures.find(([file]) => file.startsWith("26-"))![1];
    const r = solve(f.scene);
    if (r.ok || r.kind !== "invalid") throw new Error("expected invalid");
    expect(r.problems[0]).toMatchObject({ code: "sameLane", highlight: ["A", "B"] });
  });

  it("names both sirens when it can't decide", () => {
    const f = fixtures.find(([file]) => file.startsWith("29-"))![1];
    const r = solve(f.scene);
    if (r.ok || r.kind !== "unsupported") throw new Error("expected unsupported");
    expect(r.highlight).toEqual(["A", "B"]);
  });
});
