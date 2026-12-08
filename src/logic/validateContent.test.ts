import { describe, expect, it } from "vitest";
import { validateContent, type ContentBundle } from "./validateContent.ts";
import { course, reference, scenarios } from "../data/index.ts";

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const bundle = (): ContentBundle => clone({ course, scenarios, ref: reference });
const errors = (b: ContentBundle) => validateContent(b).filter((i) => i.level === "error");

describe("validateContent", () => {
  it("accepts the sample content without errors", () => {
    expect(errors(bundle())).toEqual([]);
  });

  it("reports a broken fine link with the item id", () => {
    const b = bundle();
    (b.ref as { signs: { fineId?: string }[] }).signs[0].fineId = "fine-nope";
    const found = errors(b);
    expect(found).toHaveLength(1);
    expect(found[0].where).toContain("sign-");
    expect(found[0].message).toContain("fine-nope");
  });

  it("reports a practice link to a step that doesn't exist", () => {
    const b = bundle();
    (b.ref as { rules: { practice?: string }[] }).rules[0].practice = "9.9.9";
    expect(errors(b).some((i) => i.message.includes("9.9.9"))).toBe(true);
  });

  it("reports a missing Kazakh text and a lesson that doesn't start with theory", () => {
    const b = bundle();
    const c = b.course as typeof course;
    (c.modules[0].title as { kz?: string }).kz = undefined;
    c.modules[1].lessons[0].steps.reverse();
    const found = errors(b).map((i) => i.message).join("\n");
    expect(found).toMatch(/kz/);
    expect(found).toMatch(/theory/);
  });
});
