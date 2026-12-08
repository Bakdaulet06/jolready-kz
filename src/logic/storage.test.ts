import { afterEach, describe, expect, it, vi } from "vitest";
import { STORAGE_KEY, V1_KEY, emptyState, loadState, parseState, resetProgress, saveState } from "./storage.ts";
import type { Attempt, StepProgress, StoredState } from "../types.ts";

const attempt: Attempt = { stepId: "2.2.5", moduleId: "2", weight: 2, correct: true, ts: 1 };
const step: StepProgress = { done: true, correct: true, ts: 1 };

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
    expect(parseState('{"attempts":"nope","steps":5,"lang":"fr"}')).toEqual(emptyState());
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
    });
  });
});

describe("load/save", () => {
  it("round-trips through localStorage under one key", () => {
    const storage = fakeStorage();
    vi.stubGlobal("localStorage", storage);
    const state: StoredState = { lang: "kz", steps: { "2.2.5": step }, attempts: [attempt] };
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
  it("clears steps and attempts but keeps the language", () => {
    expect(resetProgress({ lang: "kz", steps: { "2.2.5": step }, attempts: [attempt] })).toEqual(emptyState("kz"));
  });
});
