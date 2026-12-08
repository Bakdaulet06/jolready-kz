import { describe, expect, it } from "vitest";
import { MRP_KZT, formatKzt, mrpToKzt } from "./money.ts";

describe("money", () => {
  it("converts МРП to tenge with the one constant", () => {
    expect(MRP_KZT).toBe(4325);
    expect(mrpToKzt(10)).toBe(43250);
  });

  it("formats tenge with grouped digits and non-breaking spaces", () => {
    expect(formatKzt(10).replace(/\s/g, " ")).toBe("43 250 ₸");
    expect(formatKzt(10)).toContain("\u00a0");
  });
});
