import { describe, expect, it } from "vitest";
import { CITATIONS, SIGN_REF } from "../../solver/citations.ts";
import { RULES } from "../../solver/rules/index.ts";
import { reference } from "../../../data/index.ts";

describe("citations", () => {
  it("link only to reference items that exist", () => {
    const rules = new Set(reference.rules.map((r) => r.id));
    const signs = new Set(reference.signs.map((s) => s.id));
    for (const [key, c] of Object.entries(CITATIONS) as [string, { refId?: string; signRefId?: string }][]) {
      if (c.refId) expect(rules.has(c.refId), `${key}: ${c.refId}`).toBe(true);
      if (c.signRefId) expect(signs.has(c.signRefId), `${key}: ${c.signRefId}`).toBe(true);
    }
    for (const id of Object.values(SIGN_REF)) expect(signs.has(id), id).toBe(true);
  });

  it("are all marked as placeholders until verified", () => {
    for (const c of Object.values(CITATIONS)) expect(c.sample).toBe(true);
  });

  it("registry is in priority order 1–6", () => {
    expect(RULES.map((r) => r.id)).toEqual(["emergency", "traffic-light", "priority-signs", "equal-right-hand", "left-turn-yield", "pedestrians"]);
  });
});
