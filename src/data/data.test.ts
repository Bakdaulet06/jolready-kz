// Integrity checks for the content files. These must keep passing when real content replaces the samples.
import { describe, expect, it } from "vitest";
import { lessons, quizzes, scenarios, topics } from "./index.ts";
import type { L10n } from "../types.ts";

const TOPIC_IDS = ["signs", "intersections", "overtaking", "pedestrians"] as const;

function isL10n(v: unknown): v is L10n {
  const o = v as L10n | undefined;
  return !!o && typeof o.ru === "string" && o.ru.length > 0 && typeof o.kz === "string" && o.kz.length > 0;
}

describe("content data", () => {
  it("has the 4 topics, one lesson each", () => {
    expect(topics.map((t) => t.id).sort()).toEqual([...TOPIC_IDS].sort());
    for (const id of TOPIC_IDS) {
      expect(lessons.filter((l) => l.topicId === id)).toHaveLength(1);
    }
  });

  it("has at least 5 quiz questions per topic, all well-formed", () => {
    for (const id of TOPIC_IDS) {
      expect(quizzes.filter((q) => q.topicId === id).length).toBeGreaterThanOrEqual(5);
    }
    expect(new Set(quizzes.map((q) => q.id)).size).toBe(quizzes.length);
    for (const q of quizzes) {
      expect(isL10n(q.question), q.id).toBe(true);
      expect(isL10n(q.explanation), q.id).toBe(true);
      expect(q.options.every(isL10n), q.id).toBe(true);
      expect(q.correctIndex, q.id).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex, q.id).toBeLessThan(q.options.length);
    }
  });

  it("has scenarios of every type and at least one real Almaty scenario", () => {
    const types = new Set(scenarios.map((s) => s.type));
    expect(types).toEqual(new Set(["order", "lane", "stopgo"]));
    expect(scenarios.filter((s) => s.real).length).toBeGreaterThanOrEqual(1);
    expect(new Set(scenarios.map((s) => s.id)).size).toBe(scenarios.length);
  });

  it("has scenario answers that match their type and scene", () => {
    for (const s of scenarios) {
      expect(s.answer.type, s.id).toBe(s.type);
      expect(TOPIC_IDS, s.id).toContain(s.topicId);
      const carIds = s.scene.cars.map((c) => c.id);
      if (s.answer.type === "order") {
        expect([...s.answer.order].sort(), s.id).toEqual([...carIds].sort());
      }
      if (s.answer.type === "lane") {
        expect(s.scene.lanes?.map((l) => l.id), s.id).toContain(s.answer.laneId);
      }
      expect(s.scene.cars.filter((c) => c.isPlayer), s.id).toHaveLength(1);
    }
  });

  it("marks every sample item and prefixes sample rules with SAMPLE", () => {
    for (const item of [...quizzes, ...scenarios]) {
      if (item.sample) expect(item.rule.startsWith("SAMPLE"), item.id).toBe(true);
    }
  });
});
