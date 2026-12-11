import { describe, expect, it } from "vitest";
import { decodeTool, encodeTool, regulationAction, targetSide, toolAction } from "../../editor/tools.ts";
import { emptyScene } from "../../model/scene.ts";
import { car, mk, ped } from "../helpers.ts";

describe("palette tools", () => {
  it("round-trips tools through drag data and rejects anything else", () => {
    expect(decodeTool(encodeTool({ type: "add", kind: "me" }))).toEqual({ type: "add", kind: "me" });
    expect(decodeTool(encodeTool({ type: "regulate", tool: "plate" }))).toEqual({ type: "regulate", tool: "plate" });
    expect(decodeTool("hello")).toBeNull();
    expect(decodeTool('{"type":"add","kind":"tank"}')).toBeNull();
  });

  it("targets the selected approach, or the selected participant's approach", () => {
    const s = mk([car("A", "W"), ped("P", "N")]);
    expect(targetSide(s, { kind: "approach", side: "E" })).toBe("E");
    expect(targetSide(s, { kind: "participant", id: "A" })).toBe("W");
    expect(targetSide(s, { kind: "participant", id: "P" })).toBe("N");
    expect(targetSide(s, null)).toBeUndefined();
  });

  it("maps regulation tools to actions", () => {
    const s = emptyScene();
    expect(regulationAction(s, "S", "yield")).toEqual({ type: "setControl", side: "S", control: { kind: "sign", sign: "yield" } });
    expect(regulationAction(s, "S", "plate")).toEqual({ type: "setControl", side: "S", control: { kind: "sign", sign: "main", mainDirection: ["S", "W"] } });
    expect(regulationAction(s, "S", "light")).toEqual({ type: "setControl", side: "S", control: { kind: "light", state: "green" } });
    expect(regulationAction(s, "S", "crosswalk")).toEqual({ type: "setCrosswalk", side: "S", on: true });
    expect(toolAction(s, "E", { type: "add", kind: "car" })).toEqual({ type: "add", kind: "car", side: "E" });
  });

  it("points the plate at an existing road on a T junction", () => {
    // T rotation 180 closes the south; from E the left side (S) is missing, so the first other road (N) is used.
    const t = mk([], { layout: { type: "T", rotation: 180 } });
    expect(regulationAction(t, "E", "plate")).toMatchObject({ control: { mainDirection: ["E", "N"] } });
    expect(regulationAction(t, "W", "plate")).toMatchObject({ control: { mainDirection: ["W", "N"] } });
  });
});
