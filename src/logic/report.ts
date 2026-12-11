// Team report (CLAUDE.md "Evaluation" → team report): reads exported JSON files from many testers' devices,
// keeps one record per participant and aggregates pre vs post. Pure functions.
import type { AlmatyCategory, AlmatyProgress, Profile } from "../types.ts";
import { parseAlmaty } from "./storage.ts";
import { compare, csvField, EXPORT_SCHEMA, susScore } from "./evaluation.ts";
import { ALMATY_CATEGORIES } from "./trainer.ts";

export type ImportedRecord = { participantId: string; exportedAt: number; almaty: AlmatyProgress };
export type ImportError = "json" | "schema" | "noParticipant";

/** One export file → a record, or why it can't be used. Untrusted input: everything goes through the safe parser. */
export function parseExport(text: string): { ok: true; record: ImportedRecord } | { ok: false; error: ImportError } {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: "json" };
  }
  const f = data as Record<string, unknown> | null;
  if (!f || typeof f !== "object" || f.schema !== EXPORT_SCHEMA) return { ok: false, error: "schema" };
  const tests = (f.assessments ?? {}) as Record<string, unknown>;
  const almaty = parseAlmaty({ profile: f.profile, sus: f.sus, sessions: f.training, assessments: { pre: tests.pre, post: tests.post } });
  // A score in the file is not trusted: it is recomputed from the answers.
  if (almaty.sus) almaty.sus = { ...almaty.sus, score: susScore(almaty.sus.answers) ?? 0 };
  if (!almaty.profile) return { ok: false, error: "noParticipant" };
  const exportedAt = typeof f.exportedAt === "number" ? f.exportedAt : 0;
  return { ok: true, record: { participantId: almaty.profile.participantId, exportedAt, almaty } };
}

/** Adds records: one per participant, the newest export wins (the same tester may export twice). */
export function mergeRecords(existing: ImportedRecord[], added: ImportedRecord[]): ImportedRecord[] {
  const byId = new Map(existing.map((r) => [r.participantId, r]));
  for (const r of added) {
    const old = byId.get(r.participantId);
    if (!old || r.exportedAt >= old.exportedAt) byId.set(r.participantId, r);
  }
  return [...byId.values()];
}

export type ParticipantRow = {
  participantId: string;
  profile: Profile;
  /** Share of right answers 0–100; null = that test not finished. */
  pre: number | null;
  post: number | null;
  reactionPre: number | null;
  reactionPost: number | null;
  categories: { category: AlmatyCategory; pre: number | null; post: number | null }[];
  trainingSessions: number;
  sus: number | null;
};

const finished = (almaty: AlmatyProgress, phase: "pre" | "post") => {
  const s = almaty.assessments[phase];
  return s && s.finishedAt !== undefined ? s : undefined;
};

export function participantRow(r: ImportedRecord): ParticipantRow {
  const { almaty } = r;
  const c = compare(finished(almaty, "pre"), finished(almaty, "post"));
  return {
    participantId: r.participantId,
    profile: almaty.profile!,
    pre: c.scoreBefore,
    post: c.scoreAfter,
    reactionPre: c.pre?.avgReactionAll ?? null,
    reactionPost: c.post?.avgReactionAll ?? null,
    categories: ALMATY_CATEGORIES.map((category) => {
      const x = c.categories.find((y) => y.category === category);
      return { category, pre: x?.before ?? null, post: x?.after ?? null };
    }),
    trainingSessions: almaty.sessions.filter((s) => s.finishedAt !== undefined && s.answers.length > 0).length,
    sus: almaty.sus?.score ?? null,
  };
}

const mean = (xs: number[]) => (xs.length ? Math.round((xs.reduce((s, x) => s + x, 0) / xs.length) * 10) / 10 : null);
const nums = (xs: (number | null)[]) => xs.filter((x): x is number => x !== null);

export type Aggregate = {
  /** Participants imported / with both tests finished (the paired comparison uses only these). */
  participants: number;
  paired: number;
  scorePre: number | null;
  scorePost: number | null;
  /** Participants whose post score is higher / equal / lower than their pre score. */
  improved: number;
  same: number;
  worse: number;
  reactionPre: number | null;
  reactionPost: number | null;
  categories: { category: AlmatyCategory; pre: number | null; post: number | null; n: number }[];
  susMean: number | null;
  susN: number;
  profile: { experience: Record<Profile["experience"], number>; age: Record<Profile["age"], number>; mode: Record<Profile["mode"], number> };
};

export function aggregate(rows: ParticipantRow[]): Aggregate {
  const paired = rows.filter((r) => r.pre !== null && r.post !== null);
  const count = <K extends string>(keys: readonly K[], pick: (p: Profile) => K) =>
    Object.fromEntries(keys.map((k) => [k, rows.filter((r) => pick(r.profile) === k).length])) as Record<K, number>;
  return {
    participants: rows.length,
    paired: paired.length,
    scorePre: mean(nums(paired.map((r) => r.pre))),
    scorePost: mean(nums(paired.map((r) => r.post))),
    improved: paired.filter((r) => r.post! > r.pre!).length,
    same: paired.filter((r) => r.post === r.pre).length,
    worse: paired.filter((r) => r.post! < r.pre!).length,
    reactionPre: mean(nums(paired.map((r) => r.reactionPre))),
    reactionPost: mean(nums(paired.map((r) => r.reactionPost))),
    categories: ALMATY_CATEGORIES.map((category) => {
      const both = paired
        .map((r) => r.categories.find((c) => c.category === category)!)
        .filter((c) => c.pre !== null && c.post !== null);
      return { category, pre: mean(nums(both.map((c) => c.pre))), post: mean(nums(both.map((c) => c.post))), n: both.length };
    }),
    susMean: mean(nums(rows.map((r) => r.sus))),
    susN: nums(rows.map((r) => r.sus)).length,
    profile: {
      experience: count(["none", "lt2", "gt2"] as const, (p) => p.experience),
      age: count(["18-24", "25-34", "35-49", "50+"] as const, (p) => p.age),
      mode: count(["car", "scooter", "walk"] as const, (p) => p.mode),
    },
  };
}

export const REPORT_COLUMNS = [
  "participantId",
  "experience",
  "age",
  "mode",
  "preScore",
  "postScore",
  "preReactionMs",
  "postReactionMs",
  ...ALMATY_CATEGORIES.flatMap((c) => [`${c}Pre`, `${c}Post`]),
  "trainingSessions",
  "sus",
] as const;

/** Aggregate CSV: one row per participant (scores in %, empty = not taken). */
export function reportCsv(rows: ParticipantRow[]): string {
  const lines = rows.map((r) =>
    [
      r.participantId,
      r.profile.experience,
      r.profile.age,
      r.profile.mode,
      r.pre,
      r.post,
      r.reactionPre,
      r.reactionPost,
      ...r.categories.flatMap((c) => [c.pre, c.post]),
      r.trainingSessions,
      r.sus,
    ]
      .map(csvField)
      .join(","),
  );
  return [REPORT_COLUMNS.join(","), ...lines].join("\r\n") + "\r\n";
}
