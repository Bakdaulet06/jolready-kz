import { describe, expect, it } from "vitest";
import { almaty } from "../data/index.ts";
import type { AlmatyAnswer, AlmatyProgress, AlmatyScenario, Profile, TrainerSession } from "../types.ts";
import {
  CSV_COLUMNS,
  EXPORT_SCHEMA,
  assessmentStage,
  buildAssessment,
  canRun,
  compare,
  csvField,
  exportFileName,
  exportRecord,
  susScore,
  toCsv,
  withAssessmentAnswer,
  withAssessmentStarted,
  withSus,
} from "./evaluation.ts";
import { makeAnswer } from "./trainer.ts";

const { scenarios } = almaty;
const byId = (id: string) => scenarios.find((s) => s.id === id) as AlmatyScenario;
const profile: Profile = { participantId: "1234abcd-0000-4000-8000-000000000000", experience: "lt2", age: "18-24", mode: "scooter", ts: 1 };
const empty = (): AlmatyProgress => ({ sessions: [], assessments: {} });

/** A test with every situation answered: the first `right` correctly, the rest wrong. */
function answered(test: TrainerSession, right: number, reactionMs = 2000, ts = 100): TrainerSession {
  let st: AlmatyProgress = { ...empty(), assessments: { [phaseOf(test)]: test } };
  test.scenarioIds.forEach((id, i) => {
    const s = byId(id);
    const action = i < right ? s.correct : s.actions.find((a) => a !== s.correct)!;
    st = withAssessmentAnswer(st, phaseOf(test), makeAnswer(s, action, reactionMs, ts + i));
  });
  return st.assessments[phaseOf(test)]!;
}
const phaseOf = (t: TrainerSession) => (t.set.kind === "assessment" ? t.set.phase : "pre");

describe("buildAssessment", () => {
  it("pre = all of set A, post = all of set B, timer on, stable per participant", () => {
    const pre = buildAssessment(scenarios, "pre", profile.participantId, 5);
    const post = buildAssessment(scenarios, "post", profile.participantId, 5);
    const setOf = (ids: string[]) => new Set(ids.map((id) => byId(id).set));
    expect(pre.scenarioIds).toHaveLength(scenarios.filter((s) => s.set === "A").length);
    expect(post.scenarioIds).toHaveLength(scenarios.filter((s) => s.set === "B").length);
    expect(setOf(pre.scenarioIds)).toEqual(new Set(["A"]));
    expect(setOf(post.scenarioIds)).toEqual(new Set(["B"]));
    expect(pre).toMatchObject({ timer: true, set: { kind: "assessment", phase: "pre" }, startedAt: 5, answers: [] });
    expect(buildAssessment(scenarios, "pre", profile.participantId).scenarioIds).toEqual(pre.scenarioIds);
    expect(buildAssessment(scenarios, "pre", "someone-else").scenarioIds).not.toEqual(pre.scenarioIds);
  });
});

describe("withAssessmentStarted / withSus", () => {
  const answers = { experience: "none", age: "50+", mode: "car" } as const;

  it("the pre-test saves the profile with a new id; starting again keeps the test", () => {
    const st = withAssessmentStarted(empty(), { phase: "pre", scenarios, profile: answers, newId: "abc", now: 7 });
    expect(st.profile).toEqual({ participantId: "abc", ...answers, ts: 7 });
    expect(st.assessments.pre?.id).toBe("pre-abc");
    expect(withAssessmentStarted(st, { phase: "pre", scenarios, profile: answers, newId: "zzz", now: 9 })).toBe(st);
  });

  it("no profile → nothing starts; the post-test waits for its stage", () => {
    expect(withAssessmentStarted(empty(), { phase: "pre", scenarios, newId: "a", now: 1 })).toEqual(empty());
    const st = withAssessmentStarted(empty(), { phase: "pre", scenarios, profile: answers, newId: "abc", now: 7 });
    expect(withAssessmentStarted(st, { phase: "post", scenarios, newId: "x", now: 8 })).toBe(st);
  });

  it("the survey is saved only when complete, with its score", () => {
    expect(withSus(empty(), Array(10).fill(3), "  ", 4).sus).toEqual({ answers: Array(10).fill(3), score: 50, ts: 4 });
    expect(withSus(empty(), Array(10).fill(3), " fine ", 4).sus?.comment).toBe("fine");
    expect(withSus(empty(), Array(9).fill(3), "", 4).sus).toBeUndefined();
  });
});

describe("withAssessmentAnswer", () => {
  it("adds answers, closes the test with the last one, then ignores more", () => {
    const test = buildAssessment(scenarios, "pre", profile.participantId, 1);
    const done = answered(test, 3);
    expect(done.answers).toHaveLength(test.scenarioIds.length);
    expect(done.finishedAt).toBe(done.answers[done.answers.length - 1].ts);
    const st = { ...empty(), assessments: { pre: done } };
    expect(withAssessmentAnswer(st, "pre", done.answers[0])).toBe(st);
    expect(withAssessmentAnswer(empty(), "post", done.answers[0]).assessments).toEqual({});
  });
});

describe("assessmentStage", () => {
  const pre = answered(buildAssessment(scenarios, "pre", profile.participantId, 1), 5, 2000, 100);
  const training = (startedAt: number, answers = 1, finished = true): TrainerSession => ({
    id: `t${startedAt}`,
    set: { kind: "all" },
    scenarioIds: ["x"],
    timer: true,
    answers: Array.from({ length: answers }, () => pre.answers[0]),
    startedAt,
    ...(finished ? { finishedAt: startedAt + 1 } : {}),
  });

  it("walks profile → pre → train → post → done", () => {
    expect(assessmentStage(empty())).toBe("profile");
    const started = { ...empty(), profile, assessments: { pre: buildAssessment(scenarios, "pre", profile.participantId, 1) } };
    expect(assessmentStage(started)).toBe("pre");
    const afterPre: AlmatyProgress = { ...empty(), profile, assessments: { pre } };
    expect(assessmentStage(afterPre)).toBe("train");
    const trained = { ...afterPre, sessions: [training(10_000)] };
    expect(assessmentStage(trained)).toBe("post");
    const post = answered(buildAssessment(scenarios, "post", profile.participantId, 20_000), 8, 1500, 20_000);
    expect(assessmentStage({ ...trained, assessments: { pre, post } })).toBe("done");
  });

  it("training before the pre-test, unfinished or empty sessions don't unlock the post-test", () => {
    const afterPre: AlmatyProgress = { ...empty(), profile, assessments: { pre } };
    expect(assessmentStage({ ...afterPre, sessions: [training(50)] })).toBe("train");
    expect(assessmentStage({ ...afterPre, sessions: [training(10_000, 1, false)] })).toBe("train");
    expect(assessmentStage({ ...afterPre, sessions: [training(10_000, 0)] })).toBe("train");
  });

  it("each test runs once, at its own stage", () => {
    expect(canRun(empty(), "pre")).toBe(true);
    expect(canRun(empty(), "post")).toBe(false);
    const afterPre: AlmatyProgress = { ...empty(), profile, assessments: { pre } };
    expect(canRun(afterPre, "pre")).toBe(false);
    expect(canRun({ ...afterPre, sessions: [training(10_000)] }, "post")).toBe(true);
  });
});

describe("compare", () => {
  const pre = answered(buildAssessment(scenarios, "pre", profile.participantId, 1), 5, 4000);
  const post = answered(buildAssessment(scenarios, "post", profile.participantId, 1), 8, 2000);

  it("score and reaction before → after, per category", () => {
    const c = compare(pre, post);
    expect(c.scoreBefore).toBe(Math.round((5 / pre.scenarioIds.length) * 100));
    expect(c.scoreAfter).toBe(Math.round((8 / post.scenarioIds.length) * 100));
    expect(c.pre?.avgReactionAll).toBe(4000);
    expect(c.post?.avgReactionAll).toBe(2000);
    expect(c.categories.map((x) => x.category)).toEqual(["maneuvers", "brtOneWay", "scooters2026", "intersections"]);
    for (const x of c.categories) {
      expect(x.before).not.toBeNull();
      expect(x.after).not.toBeNull();
    }
  });

  it("only the pre-test, or nothing yet", () => {
    const c = compare(pre);
    expect(c.scoreAfter).toBeNull();
    expect(c.categories.every((x) => x.after === null && x.before !== null)).toBe(true);
    expect(compare()).toMatchObject({ scoreBefore: null, scoreAfter: null, categories: [] });
  });
});

describe("susScore", () => {
  it("standard SUS scoring", () => {
    expect(susScore(Array(10).fill(3))).toBe(50);
    expect(susScore([5, 1, 5, 1, 5, 1, 5, 1, 5, 1])).toBe(100);
    expect(susScore([1, 5, 1, 5, 1, 5, 1, 5, 1, 5])).toBe(0);
    expect(susScore([4, 2, 4, 2, 4, 2, 4, 2, 4, 2])).toBe(75);
  });

  it("rejects incomplete or out-of-range answers", () => {
    expect(susScore(Array(9).fill(3))).toBeNull();
    expect(susScore([...Array(9).fill(3), 6])).toBeNull();
    expect(susScore([...Array(9).fill(3), 2.5])).toBeNull();
    expect(susScore([...Array(9).fill(3), 0])).toBeNull();
  });
});

describe("export", () => {
  const pre = answered(buildAssessment(scenarios, "pre", profile.participantId, 1), 5);
  const timeout: AlmatyAnswer = { ...pre.answers[0], action: null, correct: false, timedOut: true, reactionMs: 8000 };
  const train: TrainerSession = { id: "t", set: { kind: "all" }, scenarioIds: ["x"], timer: true, answers: [timeout], startedAt: 500, finishedAt: 600 };
  const st: AlmatyProgress = { sessions: [train], profile, assessments: { pre }, sus: { answers: Array(10).fill(3), score: 50, ts: 9 } };

  it("JSON: the whole record, read back unchanged", () => {
    const file = exportRecord(st, 777);
    expect(file).toMatchObject({ schema: EXPORT_SCHEMA, exportedAt: 777, participantId: profile.participantId, profile });
    expect(file.assessments).toEqual({ pre, post: null });
    expect(file.training).toEqual([train]);
    expect(JSON.parse(JSON.stringify(file))).toEqual(file);
    expect(exportRecord(empty(), 1)).toMatchObject({ participantId: null, profile: null, sus: null, training: [] });
  });

  it("CSV: header, one row per answer in pre / post / train order, timeout with an empty action", () => {
    const lines = toCsv(st).trimEnd().split("\r\n");
    expect(lines[0]).toBe(CSV_COLUMNS.join(","));
    expect(lines).toHaveLength(1 + pre.answers.length + 1);
    const first = pre.answers[0];
    expect(lines[1]).toBe(
      [profile.participantId, "pre", first.scenarioId, first.category, first.action, first.correct, first.reactionMs, first.timedOut, first.ts].join(","),
    );
    expect(lines[lines.length - 1]).toBe([profile.participantId, "train", timeout.scenarioId, timeout.category, "", "false", "8000", "true", timeout.ts].join(","));
  });

  it("CSV fields are quoted when needed", () => {
    expect(csvField("plain")).toBe("plain");
    expect(csvField('a "b", c')).toBe('"a ""b"", c"');
    expect(csvField("two\nlines")).toBe('"two\nlines"');
    expect(csvField(null)).toBe("");
    expect(csvField(false)).toBe("false");
  });

  it("file names", () => {
    expect(exportFileName(st, "csv", Date.UTC(2026, 11, 10))).toBe("jolready-almaty-1234abcd-2026-12-10.csv");
    expect(exportFileName(empty(), "json", Date.UTC(2026, 0, 2))).toBe("jolready-almaty-anon-2026-01-02.json");
  });
});
