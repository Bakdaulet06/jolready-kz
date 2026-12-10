import { describe, expect, it } from "vitest";
import { almaty } from "../data/index.ts";
import type { AlmatyAnswer, AlmatyScenario, Attempt, TrainerSession } from "../types.ts";
import {
  answerAttempt,
  buildSession,
  categoryUnit,
  currentSession,
  formatClock,
  formatSeconds,
  makeAnswer,
  setScenarios,
  summarize,
  timerPhase,
  trainableHotspots,
  trainingPool,
  weakCategories,
  withAnswer,
  withFinished,
  withSessionStarted,
  type BuildInput,
} from "./trainer.ts";
import { moduleScore } from "./readiness.ts";
import { MAX_SESSIONS } from "./storage.ts";

const { scenarios, hotspots } = almaty;
const base: BuildInput = { scenarios, hotspots, set: { kind: "all" }, count: 10, timer: true, attempts: [], sessions: [], id: "s1", now: 100 };
const byId = (id: string) => scenarios.find((s) => s.id === id) as AlmatyScenario;

const answer = (scenarioId: string, correct: boolean, reactionMs: number, extra: Partial<AlmatyAnswer> = {}): AlmatyAnswer => ({
  scenarioId,
  category: byId(scenarioId).category,
  action: correct ? byId(scenarioId).correct : "proceed",
  correct,
  reactionMs,
  timedOut: false,
  ts: 1,
  ...extra,
});

describe("training pool", () => {
  it("leaves out assessment set B so the post-test stays unseen", () => {
    const pool = trainingPool(scenarios);
    expect(pool.length).toBeGreaterThan(0);
    expect(pool.every((s) => s.set !== "B")).toBe(true);
    expect(pool).toHaveLength(scenarios.filter((s) => s.set !== "B").length);
  });

  it("offers only hotspots that have a training situation", () => {
    const zones = trainableHotspots(hotspots, scenarios);
    const pool = new Set(trainingPool(scenarios).map((s) => s.id));
    expect(zones.length).toBeGreaterThan(0);
    for (const h of zones) expect(h.scenarioIds.some((id) => pool.has(id))).toBe(true);
  });
});

describe("buildSession", () => {
  it("all: shuffled, cut to the size, never a B situation", () => {
    const s = buildSession({ ...base, count: 5 });
    expect(s.scenarioIds).toHaveLength(5);
    expect(new Set(s.scenarioIds).size).toBe(5);
    expect(s.scenarioIds.every((id) => byId(id).set !== "B")).toBe(true);
    expect(s).toMatchObject({ id: "s1", set: { kind: "all" }, timer: true, answers: [], startedAt: 100 });
  });

  it("is the same for the same id (stable shuffle) and differs between ids", () => {
    expect(buildSession(base).scenarioIds).toEqual(buildSession(base).scenarioIds);
    expect(buildSession({ ...base, id: "s2" }).scenarioIds).not.toEqual(buildSession(base).scenarioIds);
  });

  it("uses what the set has when it is smaller than the size", () => {
    const s = buildSession({ ...base, set: { kind: "category", category: "brtOneWay" } });
    expect(s.scenarioIds.length).toBe(trainingPool(scenarios).filter((x) => x.category === "brtOneWay").length);
    expect(s.scenarioIds.every((id) => byId(id).category === "brtOneWay")).toBe(true);
  });

  it("zone: only the hotspot's training situations", () => {
    const zone = trainableHotspots(hotspots, scenarios)[0];
    const s = buildSession({ ...base, set: { kind: "zone", hotspotId: zone.id } });
    expect(s.scenarioIds.length).toBeGreaterThan(0);
    expect(s.scenarioIds.every((id) => zone.scenarioIds.includes(id) && byId(id).set !== "B")).toBe(true);
    expect(buildSession({ ...base, set: { kind: "zone", hotspotId: "nope" } }).scenarioIds).toEqual([]);
  });

  it("weak: the weakest category comes first", () => {
    const attempts: Attempt[] = [
      { stepId: "x", moduleId: categoryUnit("maneuvers"), weight: 2, correct: true, ts: 1 },
      { stepId: "y", moduleId: categoryUnit("intersections"), weight: 2, correct: false, ts: 2 },
    ];
    const list = setScenarios({ ...base, set: { kind: "weak" }, attempts });
    const firstCount = trainingPool(scenarios).filter((s) => s.category === "intersections").length;
    expect(list.slice(0, firstCount).every((s) => s.category === "intersections")).toBe(true);
    expect(list).toHaveLength(trainingPool(scenarios).length);
  });

  it("weak with no answers yet: like all", () => {
    expect(setScenarios({ ...base, set: { kind: "weak" } })).toEqual(setScenarios(base));
  });

  it("mistakes: every wrong situation of that session, in order, whatever the size", () => {
    const [a, b, c] = trainingPool(scenarios).map((s) => s.id);
    const from: TrainerSession = {
      id: "old",
      set: { kind: "all" },
      scenarioIds: [a, b, c],
      timer: true,
      answers: [answer(a, false, 1000), answer(b, true, 1000), answer(c, false, 1000, { action: null, timedOut: true })],
      startedAt: 1,
      finishedAt: 2,
    };
    const s = buildSession({ ...base, count: 1, set: { kind: "mistakes", fromSession: "old" }, sessions: [from] });
    expect(s.scenarioIds).toEqual([a, c]);
  });
});

describe("weakCategories", () => {
  it("orders tried categories by score, then the untried ones; retries don't count", () => {
    const attempts: Attempt[] = [
      { stepId: "1", moduleId: categoryUnit("brtOneWay"), weight: 2, correct: true, ts: 1 },
      { stepId: "2", moduleId: categoryUnit("scooters2026"), weight: 2, correct: false, ts: 2 },
      { stepId: "3", moduleId: categoryUnit("maneuvers"), weight: 2, correct: false, ts: 3, retry: true },
    ];
    expect(weakCategories(attempts)).toEqual(["scooters2026", "brtOneWay", "maneuvers", "intersections"]);
  });
});

describe("answers", () => {
  const sc = trainingPool(scenarios)[0];

  it("right action → correct; other action → wrong", () => {
    expect(makeAnswer(sc, sc.correct, 2412.6, 7)).toEqual({
      scenarioId: sc.id,
      category: sc.category,
      action: sc.correct,
      correct: true,
      reactionMs: 2413,
      timedOut: false,
      ts: 7,
    });
    const other = sc.actions.find((a) => a !== sc.correct)!;
    expect(makeAnswer(sc, other, 1000, 7).correct).toBe(false);
  });

  it("timeout → wrong with timedOut", () => {
    expect(makeAnswer(sc, null, 8000, 7)).toMatchObject({ action: null, correct: false, timedOut: true, reactionMs: 8000 });
  });

  it("feeds readiness per category with weight 2", () => {
    const a = makeAnswer(sc, sc.correct, 1000, 7);
    expect(answerAttempt(a)).toEqual({ stepId: sc.id, moduleId: categoryUnit(sc.category), weight: 2, correct: true, ts: 7 });
    expect(moduleScore([answerAttempt(a)], categoryUnit(sc.category))).toBe(100);
  });
});

describe("currentSession", () => {
  const s: TrainerSession = { id: "a", set: { kind: "all" }, scenarioIds: [], timer: false, answers: [], startedAt: 1 };
  it("is the latest unfinished session", () => {
    expect(currentSession({ assessments: {}, sessions:[] })).toBeUndefined();
    expect(currentSession({ assessments: {}, sessions:[s] })).toBe(s);
    expect(currentSession({ assessments: {}, sessions:[s, { ...s, id: "b", finishedAt: 2 }] })).toBeUndefined();
  });
});

describe("session state", () => {
  const s: TrainerSession = { id: "a", set: { kind: "all" }, scenarioIds: ["alm-a1-blocked-lane"], timer: true, answers: [], startedAt: 1 };
  const a = answer("alm-a1-blocked-lane", true, 1000);

  it("start closes an unfinished session; answers go to the current one until it is full; finish closes it", () => {
    let st = withSessionStarted({ assessments: {}, sessions:[] }, s, 1);
    st = withSessionStarted(st, { ...s, id: "b" }, 5);
    expect(st.sessions.map((x) => [x.id, x.finishedAt])).toEqual([["a", 5], ["b", undefined]]);
    st = withAnswer(st, a);
    st = withAnswer(st, a); // full: ignored
    expect(st.sessions[1].answers).toEqual([a]);
    st = withFinished(st, 9);
    expect(st.sessions[1].finishedAt).toBe(9);
    expect(withAnswer(st, a)).toBe(st); // nothing open
  });

  it("finish by id closes only that session", () => {
    let st = withSessionStarted({ assessments: {}, sessions:[{ ...s, finishedAt: 2 }] }, { ...s, id: "b" }, 3);
    st = withFinished(st, 9, "a");
    expect(st.sessions.map((x) => x.finishedAt)).toEqual([2, undefined]);
    st = withFinished(st, 9, "b");
    expect(st.sessions[1].finishedAt).toBe(9);
  });

  it("keeps at most MAX_SESSIONS", () => {
    let st = { assessments: {}, sessions:[] as TrainerSession[] };
    for (let i = 0; i < MAX_SESSIONS + 3; i++) st = withSessionStarted(st, { ...s, id: `s${i}` }, i);
    expect(st.sessions).toHaveLength(MAX_SESSIONS);
    expect(st.sessions[MAX_SESSIONS - 1].id).toBe(`s${MAX_SESSIONS + 2}`);
  });
});

describe("summarize", () => {
  const [a, b, c] = trainingPool(scenarios).map((s) => s.id);
  const session: TrainerSession = {
    id: "s",
    set: { kind: "all" },
    scenarioIds: [a, b, c],
    timer: true,
    answers: [answer(a, true, 2000), answer(b, false, 3000), answer(c, true, 4000)],
    startedAt: 1,
  };

  it("score, both reaction averages, mistakes with their place", () => {
    const s = summarize(session);
    expect(s.correct).toBe(2);
    expect(s.total).toBe(3);
    expect(s.avgReactionCorrect).toBe(3000);
    expect(s.avgReactionAll).toBe(3000);
    expect(s.mistakes).toEqual([{ n: 2, answer: session.answers[1] }]);
  });

  it("per category, only the categories that came up", () => {
    const s = summarize(session);
    const total = s.categories.reduce((n, c) => n + c.total, 0);
    expect(total).toBe(3);
    for (const c of s.categories) expect(c.pct).toBe(Math.round((c.correct / c.total) * 100));
  });

  it("no answers → nothing to average", () => {
    const s = summarize({ ...session, answers: [] });
    expect(s).toMatchObject({ correct: 0, total: 0, avgReactionCorrect: null, avgReactionAll: null, categories: [], mistakes: [] });
  });

  it("all wrong → no correct-only average", () => {
    const s = summarize({ ...session, answers: [answer(a, false, 1000), answer(b, false, 2000)] });
    expect(s.avgReactionCorrect).toBeNull();
    expect(s.avgReactionAll).toBe(1500);
  });
});

describe("timer and formatting", () => {
  it("phases", () => {
    expect(timerPhase(5400)).toBe("normal");
    expect(timerPhase(3000)).toBe("urgent");
    expect(timerPhase(1)).toBe("urgent");
    expect(timerPhase(0)).toBe("timeout");
  });

  it("formats like the design", () => {
    expect(formatSeconds(2400)).toBe("2,4");
    expect(formatSeconds(-5)).toBe("0,0");
    expect(formatClock(5400)).toBe("05.4");
    expect(formatClock(10000)).toBe("10.0");
    expect(formatClock(0)).toBe("00.0");
  });
});
