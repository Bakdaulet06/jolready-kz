import { useMemo } from "react";
import { useProgress } from "../ProgressContext.ts";
import type { L10n, Lang } from "../types.ts";
import ru from "./ru.json";
import kz from "./kz.json";

export type Dict = { [key: string]: string | Dict };
export type Vars = Record<string, string | number>;

export const DICTS: Record<Lang, Dict> = { ru, kz };

/** Looks up "a.b.c" in a dictionary. A missing key returns the key itself, so gaps show up in QA. */
export function translate(dict: Dict, key: string, vars?: Vars): string {
  let node: string | Dict | undefined = dict;
  for (const part of key.split(".")) {
    node = typeof node === "object" ? node[part] : undefined;
  }
  if (typeof node !== "string") return key;
  if (!vars) return node;
  return node.replace(/\{(\w+)\}/g, (match, name: string) => (name in vars ? String(vars[name]) : match));
}

/** Picks the current language from a content string, falling back to Russian. */
export function pickL10n(field: L10n | undefined, lang: Lang): string {
  if (!field) return "";
  return field[lang] || field.ru;
}

const PLURAL_RULES: Record<Lang, Intl.PluralRules> = {
  ru: new Intl.PluralRules("ru"),
  kz: new Intl.PluralRules("kk"),
};

/** Picks `base.one|few|many|other` for the number `n` and fills in {n} (plus any other vars). */
export function translatePlural(dict: Dict, lang: Lang, base: string, n: number, vars?: Vars): string {
  return translate(dict, `${base}.${PLURAL_RULES[lang].select(n)}`, { ...vars, n });
}

export function useT() {
  const { lang } = useProgress();
  return useMemo(
    () => ({
      lang,
      t: (key: string, vars?: Vars) => translate(DICTS[lang], key, vars),
      plural: (base: string, n: number, vars?: Vars) => translatePlural(DICTS[lang], lang, base, n, vars),
      pick: (field: L10n | undefined) => pickL10n(field, lang),
    }),
    [lang],
  );
}
