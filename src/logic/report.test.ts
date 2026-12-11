import { describe, expect, it } from "vitest";
import { almaty } from "../data/index.ts";
import type { AlmatyProgress, AlmatyScenario, AssessmentPhase, Profile, TrainerSession } from "../types.ts";
import { buildAssessment, exportRecord, withAssessmentAnswer } from "./evaluation.ts";
import { aggregate, mergeRecords, parseExport, participantRow, REPORT_COLUMNS, reportCsv, type ImportedRecord } from "./report.ts";
import { makeAnswer } from "./trainer.ts";

const { scenarios } = almaty;
const byId = (id: string) => scenarios.find((s) => s.id === id) as AlmatyScenario;

/** A finished test with the first `right` situations answered correctly. */
function test(phase: AssessmentPhase, pid: string, right: number, reactionMs: number): TrainerSession {
  let st: AlmatyProgress = { sessions: [], assessments: { [phase]: buildAssessment(scenarios, phase, pid, 1) } };
  st.assessments[phase]!.scenarioIds.forEach((id, i) => {
    const s = byId(id);
    const action = i < right ? s.correct : s.actions.find((a) => a !== s.correct)!;
    st = withAssessmentAnswer(st, phase, makeAnswer(s, action, reactionMs, 10 + i));
  });
  return st.assessments[phase]!;
}

function participant(pid: string, pre: number, post: number | null, sus?: number[]): AlmatyProgress {
  const profile: Profile = { participantId: pid, experience: "none", age: "18-24", mode: pid.startsWith("s") ? "scooter" : "car", ts: 1 };
  return {
    profile,
    sessions: [],
    assessments: { pre: test("pre", pid, pre, 3000), ...(post !== null ? { post: test("post", pid, post, 2000) } : {}) },
    ...(sus ? { sus: { answers: sus, score: 0, ts: 5 } } : {}),
  };
}
const file = (a: AlmatyProgress, at = 100) => JSON.stringify(exportRecord(a, at));
const rec = (a: AlmatyProgress, at = 100): ImportedRecord => {
  const r = parseExport(file(a, at));
  if (!r.ok) throw new Error(r.error);
  return r.record;
};

describe("parseExport", () => {
  it("reads an export file and recomputes the SUS score", () => {
    const r = parseExport(file(participant("p1", 5, 8, [4, 2, 4, 2, 4, 2, 4, 2, 4, 2])));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.record.participantId).toBe("p1");
      expect(r.record.almaty.sus?.score).toBe(75);
      expect(r.record.almaty.assessments.post?.answers).toHaveLength(10);
    }
  });

  it("rejects bad JSON, another format and files without a participant", () => {
    expect(parseExport("{nope")).toEqual({ ok: false, error: "json" });
    expect(parseExport(JSON.stringify({ schema: "other" }))).toEqual({ ok: false, error: "schema" });
    expect(parseExport(file({ sessions: [], assessments: {} }))).toEqual({ ok: false, error: "noParticipant" });
  });
});

describe("mergeRecords", () => {
  it("keeps one record per participant, the newest export", () => {
    const old = rec(participant("p1", 5, null), 100);
    const newer = rec(participant("p1", 5, 9), 200);
    const other = rec(participant("p2", 3, 4), 50);
    const merged = mergeRecords([old], [other, newer]);
    expect(merged).toHaveLength(2);
    expect(merged.find((r) => r.participantId === "p1")?.exportedAt).toBe(200);
    expect(mergeRecords(merged, [old]).find((r) => r.participantId === "p1")?.exportedAt).toBe(200);
  });
});

describe("aggregate", () => {
  it("compares pre vs post only for participants with both tests", () => {
    const rows = [rec(participant("p1", 5, 8)), rec(participant("p2", 6, 6)), rec(participant("s3", 7, 5)), rec(participant("p4", 2, null))].map(
      participantRow,
    );
    const a = aggregate(rows);
    expect(a).toMatchObject({ participants: 4, paired: 3, improved: 1, same: 1, worse: 1 });
    expect(a.scorePre).toBe(60); // (50 + 60 + 70) / 3
    expect(a.scorePost).toBe(63.3); // (80 + 60 + 50) / 3
    expect(a.reactionPre).toBe(3000);
    expect(a.reactionPost).toBe(2000);
    expect(a.profile.mode).toEqual({ car: 3, scooter: 1, walk: 0 });
    expect(a.categories.every((c) => c.n === 3)).toBe(true);
  });

  it("SUS mean over everyone who answered it; empty input gives nulls", () => {
    const rows = [rec(participant("p1", 5, 8, [5, 1, 5, 1, 5, 1, 5, 1, 5, 1])), rec(participant("p2", 5, 8, [3, 3, 3, 3, 3, 3, 3, 3, 3, 3])), rec(participant("p3", 5, 8))].map(
      participantRow,
    );
    expect(aggregate(rows)).toMatchObject({ susMean: 75, susN: 2 });
    expect(aggregate([])).toMatchObject({ participants: 0, paired: 0, scorePre: null, susMean: null });
  });
});

describe("reportCsv", () => {
  it("one row per participant, empty cells for missing tests", () => {
    const csv = reportCsv([rec(participant("p1", 5, 8)), rec(participant("p2", 4, null))].map(participantRow));
    const lines = csv.trimEnd().split("\r\n");
    expect(lines[0]).toBe(REPORT_COLUMNS.join(","));
    expect(lines).toHaveLength(3);
    const p2 = lines[2].split(",");
    expect(p2[0]).toBe("p2");
    expect(p2[4]).toBe("40");
    expect(p2[5]).toBe("");
    expect(p2).toHaveLength(REPORT_COLUMNS.length);
  });
});
