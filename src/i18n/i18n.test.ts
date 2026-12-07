import { describe, expect, it } from "vitest";
import { DICTS, pickL10n, translate, type Dict } from "./useT.ts";

function keys(dict: Dict, prefix = ""): string[] {
  return Object.entries(dict).flatMap(([k, v]) => (typeof v === "string" ? [prefix + k] : keys(v, `${prefix}${k}.`)));
}

describe("i18n", () => {
  it("has the same keys in Russian and Kazakh", () => {
    expect(keys(DICTS.kz).sort()).toEqual(keys(DICTS.ru).sort());
  });

  it("translates nested keys and fills in variables", () => {
    const dict = { a: { b: "Выбрано {n} из {total}" } };
    expect(translate(dict, "a.b", { n: 1, total: 3 })).toBe("Выбрано 1 из 3");
  });

  it("returns the key itself when it is missing", () => {
    expect(translate({ a: { b: "x" } }, "a.c")).toBe("a.c");
    expect(translate({ a: { b: "x" } }, "a")).toBe("a");
  });

  it("picks the language from content and falls back to Russian", () => {
    expect(pickL10n({ ru: "Да", kz: "Иә" }, "kz")).toBe("Иә");
    expect(pickL10n({ ru: "Да", kz: "" }, "kz")).toBe("Да");
    expect(pickL10n(undefined, "ru")).toBe("");
  });
});
