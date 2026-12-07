import { afterEach, describe, expect, it, vi } from "vitest";
import { STORAGE_KEY, emptyState, loadState, parseState, resetProgress, saveState } from "./storage.ts";
import type { Attempt } from "../types.ts";

const attempt: Attempt = { itemId: "s1", kind: "scenario", topicId: "intersections", correct: true, ts: 1 };

function fakeStorage() {
  const data = new Map<string, string>();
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
    expect(parseState('{"attempts":"nope","lang":"fr"}')).toEqual(emptyState());
  });

  it("keeps valid attempts and language, drops invalid attempts", () => {
    const retry = { ...attempt, retry: true };
    const raw = JSON.stringify({ lang: "kz", attempts: [attempt, retry, { itemId: 5 }, { ...attempt, topicId: "x" }, { ...attempt, retry: "y" }] });
    expect(parseState(raw)).toEqual({ lang: "kz", attempts: [attempt, retry], lessonsRead: [] });
  });

  it("loads lessonsRead, dropping unknown topics and duplicates", () => {
    const raw = JSON.stringify({ lang: "ru", attempts: [], lessonsRead: ["signs", "nope", "signs", "pedestrians"] });
    expect(parseState(raw).lessonsRead).toEqual(["signs", "pedestrians"]);
  });

  it("still loads saves from before lessonsRead existed", () => {
    expect(parseState(JSON.stringify({ lang: "kz", attempts: [attempt] }))).toEqual({ lang: "kz", attempts: [attempt], lessonsRead: [] });
  });
});

describe("load/save", () => {
  it("round-trips through localStorage under one key", () => {
    const storage = fakeStorage();
    vi.stubGlobal("localStorage", storage);
    const state = { lang: "kz" as const, attempts: [attempt], lessonsRead: ["signs" as const] };
    saveState(state);
    expect(storage.getItem(STORAGE_KEY)).not.toBeNull();
    expect(loadState()).toEqual(state);
  });

  it("falls back to an empty state when storage throws", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    });
    expect(loadState()).toEqual(emptyState());
    expect(() => saveState(emptyState())).not.toThrow();
  });
});

describe("resetProgress", () => {
  it("clears attempts and lessons read but keeps the language", () => {
    expect(resetProgress({ lang: "kz", attempts: [attempt], lessonsRead: ["signs"] })).toEqual(emptyState("kz"));
  });
});
