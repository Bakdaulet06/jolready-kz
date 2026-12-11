import { afterEach, describe, expect, it, vi } from "vitest";
import { MAX_SESSIONS, STORAGE_KEY, V1_KEY, emptyAlmaty, emptyState, loadState, parseState, resetProgress, saveState } from "./storage.ts";
import type { AlmatyAnswer, Attempt, StepProgress, StoredState, TrainerSession } from "../types.ts";

const attempt: Attempt = { stepId: "2.2.5", moduleId: "2", weight: 2, correct: true, ts: 1 };
const step: StepProgress = { done: true, correct: true, ts: 1 };
const answer: AlmatyAnswer = { scenarioId: "alm-a1", category: "maneuvers", action: "yield", correct: true, reactionMs: 2400, timedOut: false, ts: 5 };
const session: TrainerSession = { id: "s1", set: { kind: "all" }, scenarioIds: ["alm-a1"], timer: true, answers: [answer], startedAt: 4 };

function fakeStorage(init: Record<string, string> = {}) {
  const data = new Map<string, string>(Object.entries(init));
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  };
}

afterEach(() => vi.unstubAllGlobals());

describe("parseState", () => {
  it("returns an empty Russian state for missing or broken data", () => {
    expect(parseState(null)).toEqual(emptyState());
    expect(parseState("not json{")).toEqual(emptyState());
    expect(parseState("null")).toEqual(emptyState());
    expect(parseState('{"attempts":"nope","steps":5,"lang":"fr","almaty":7}')).toEqual(emptyState());
  });

  it("keeps valid steps and attempts, drops invalid ones", () => {
    const retry = { ...attempt, retry: true };
    const raw = JSON.stringify({
      lang: "kz",
      steps: { "2.2.1": step, "2.2.2": { done: "yes" }, "2.2.3": { done: true, correct: null, ts: 2 } },
      attempts: [attempt, retry, { stepId: 5 }, { ...attempt, weight: 3 }, { ...attempt, retry: "y" }],
    });
    expect(parseState(raw)).toEqual({
      lang: "kz",
      steps: { "2.2.1": step, "2.2.3": { done: true, correct: null, ts: 2 } },
      attempts: [attempt, retry],
      almaty: emptyAlmaty(),
    });
  });

  it("keeps valid training sessions and answers, drops broken ones", () => {
    const timedOut = { ...answer, action: null, correct: false, timedOut: true };
    const raw = JSON.stringify({
      almaty: {
        sessions: [
          { ...session, answers: [answer, timedOut, { ...answer, action: "fly" }, { ...answer, category: "x" }] },
          { ...session, id: 5 },
          { ...session, set: { kind: "zone" } },
          { ...session, id: "s2", set: { kind: "category", category: "brtOneWay" }, finishedAt: 9 },
        ],
      },
    });
    expect(parseState(raw).almaty.sessions).toEqual([
      { ...session, answers: [answer, timedOut] },
      { ...session, id: "s2", set: { kind: "category", category: "brtOneWay" }, finishedAt: 9 },
    ]);
  });

  it("keeps a valid profile, tests in their own slot and a complete survey; drops broken ones", () => {
    const profile = { participantId: "p1", experience: "none", age: "25-34", mode: "walk", ts: 3 };
    const pre = { ...session, id: "pre-p1", set: { kind: "assessment", phase: "pre" } };
    const sus = { answers: Array(10).fill(4), score: 75, comment: "ok", ts: 8 };
    const good = parseState(JSON.stringify({ almaty: { sessions: [], profile, assessments: { pre }, sus } })).almaty;
    expect(good).toEqual({ sessions: [], profile, assessments: { pre }, sus });

    const bad = parseState(
      JSON.stringify({
        almaty: {
          profile: { ...profile, age: "12" },
          assessments: { pre: { ...pre, set: { kind: "assessment", phase: "post" } }, post: { ...pre, set: { kind: "all" } } },
          sus: { ...sus, answers: Array(9).fill(4) },
        },
      }),
    ).almaty;
    expect(bad).toEqual(emptyAlmaty());
  });

  it("keeps only the latest sessions", () => {
    const many = Array.from({ length: MAX_SESSIONS + 5 }, (_, i) => ({ ...session, id: `s${i}` }));
    const sessions = parseState(JSON.stringify({ almaty: { sessions: many } })).almaty.sessions;
    expect(sessions).toHaveLength(MAX_SESSIONS);
    expect(sessions[0].id).toBe("s5");
  });
});

describe("load/save", () => {
  it("round-trips through localStorage under one key", () => {
    const storage = fakeStorage();
    vi.stubGlobal("localStorage", storage);
    const state: StoredState = { lang: "kz", steps: { "2.2.5": step }, attempts: [attempt], almaty: { sessions: [session], assessments: {} } };
    saveState(state);
    expect(storage.getItem(STORAGE_KEY)).not.toBeNull();
    expect(loadState()).toEqual(state);
  });

  it("carries only the language over from a v1 save", () => {
    vi.stubGlobal("localStorage", fakeStorage({ [V1_KEY]: JSON.stringify({ lang: "kz", attempts: [{ itemId: "x" }] }) }));
    expect(loadState()).toEqual(emptyState("kz"));
  });

  it("falls back to an empty state when storage throws", () => {
    const boom = () => {
      throw new Error("blocked");
    };
    vi.stubGlobal("localStorage", { getItem: boom, setItem: boom });
    expect(loadState()).toEqual(emptyState());
    expect(() => saveState(emptyState())).not.toThrow();
  });
});

describe("resetProgress", () => {
  it("clears steps, attempts and the Almaty sessions but keeps the language", () => {
    expect(resetProgress({ lang: "kz", steps: { "2.2.5": step }, attempts: [attempt], almaty: { sessions: [session], assessments: {} } })).toEqual(emptyState("kz"));
  });
});
