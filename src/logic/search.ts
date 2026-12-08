// Reference search (/ref/search). Looks in both languages at once, so a learner can type in either.
import type { L10n, Reference } from "../types.ts";

/** Lower case, ё → е, collapsed spaces. */
export function normalize(text: string): string {
  return text.toLowerCase().replace(/ё/g, "е").replace(/\s+/g, " ").trim();
}

const inText = (q: string, ...fields: (L10n | string | undefined)[]) =>
  fields.some((f) => f !== undefined && (typeof f === "string" ? [f] : [f.ru, f.kz]).some((s) => normalize(s).includes(q)));

/** Numbers match from the start: "2.4" finds sign 2.4 but not rule 12.4; "13" finds 13.9 and 13.12. */
const inNumber = (q: string, number: string) => normalize(number).startsWith(q);

export type SearchResults = Pick<Reference, "signs" | "rules" | "fines" | "terms" | "signals" | "dtp">;

export function searchReference(ref: Reference, query: string): SearchResults {
  const q = normalize(query);
  if (!q) return { signs: [], rules: [], fines: [], terms: [], signals: [], dtp: [] };
  return {
    signs: ref.signs.filter((s) => inNumber(q, s.number) || inText(q, s.name, s.meaning)),
    rules: ref.rules.filter((r) => inNumber(q, r.number) || inText(q, r.title, r.plain)),
    fines: ref.fines.filter((f) => inText(q, f.violation, f.article)),
    terms: ref.terms.filter((t) => inText(q, t.term, t.plain)),
    signals: ref.signals.filter((s) => inText(q, s.name)),
    dtp: ref.dtp.filter((d) => inText(q, d.title)),
  };
}

export const resultCount = (r: SearchResults) => Object.values(r).reduce((n, list) => n + list.length, 0);
