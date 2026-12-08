// Reference-book helpers: routes by id, prev/next, letter groups, "rule of the day" and the like.
// Pure functions over the reference data; they work for any number of items.
import type { RefRule, RefSign, StepProgress } from "../types.ts";

/** Route of a reference item by its id prefix; null when the item has no screen (markings for now). */
export function refPath(id: string): string | null {
  const routes: [string, string][] = [
    ["sign-", "/ref/signs/"],
    ["rule-", "/ref/rules/"],
    ["fine-", "/ref/fines/"],
    ["term-", "/ref/terms/"],
    ["signal-", "/ref/signals/"],
    ["dtp-", "/ref/dtp/"],
  ];
  const hit = routes.find(([prefix]) => id.startsWith(prefix));
  return hit ? hit[1] + encodeURIComponent(id) : null;
}

/** The items before and after this one in list order (sign card "Предыдущий / Следующий"). */
export function prevNext<T extends { id: string }>(items: T[], id: string): { prev?: T; next?: T } {
  const i = items.findIndex((x) => x.id === id);
  if (i < 0) return {};
  return { prev: items[i - 1], next: items[i + 1] };
}

/** Distinct values in first-seen order (filter tabs show only groups / topics that have items). */
export function uniqueInOrder<T>(values: T[]): T[] {
  return [...new Set(values)];
}

/** Alphabetical list with letter dividers (terms screen), sorted in the given language. */
export function byLetter<T>(items: T[], label: (item: T) => string, locale: string): { letter: string; items: T[] }[] {
  const sorted = [...items].sort((a, b) => label(a).localeCompare(label(b), locale));
  const groups: { letter: string; items: T[] }[] = [];
  for (const item of sorted) {
    const letter = label(item).trim().charAt(0).toLocaleUpperCase(locale);
    const last = groups[groups.length - 1];
    if (last && last.letter === letter) last.items.push(item);
    else groups.push({ letter, items: [item] });
  }
  return groups;
}

/** "Раздел 13" for rule "13.12": the part before the first dot. */
export const ruleSection = (number: string) => number.split(".")[0];

/** "Правило дня": one rule with a practice step, the same for the whole day. */
export function ruleOfDay(rules: RefRule[], date: Date): RefRule | undefined {
  const pool = rules.filter((r) => r.practice);
  const list = pool.length ? pool : rules;
  if (!list.length) return undefined;
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
  return list[day % list.length];
}

/** "Не путать с…" tile: the first sign whose look-alike is in the list too. */
export function confusePair(signs: RefSign[]): [RefSign, RefSign] | null {
  for (const sign of signs) {
    const other = sign.confuseWith.map((id) => signs.find((s) => s.id === id)).find(Boolean);
    if (other) return [sign, other];
  }
  return null;
}

/** "Изучено N из M": signs whose practice step is done. */
export function signsStudied(signs: RefSign[], steps: Record<string, StepProgress>): number {
  return signs.filter((s) => s.practice && steps[s.practice]?.done).length;
}

/** "Недавно открытые": newest first, no repeats, at most `max`. */
export function pushRecent(list: string[], id: string, max = 4): string[] {
  return [id, ...list.filter((x) => x !== id)].slice(0, max);
}
