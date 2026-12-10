import { describe, expect, it } from "vitest";
import { almaty } from "../data/index.ts";
import type { ScooterZoneTask } from "../types.ts";
import { checkZones, orderedZones, SCOOTER_UNIT, toggleZone } from "./scooters.ts";

const task: ScooterZoneTask = {
  id: "t",
  zones: [
    { id: "roadRightEdge", allowed: false, note: { ru: "", kz: "" } },
    { id: "sidewalk", allowed: false, note: { ru: "", kz: "" } },
    { id: "bikeLane", allowed: true, note: { ru: "", kz: "" } },
  ],
  explanation: { ru: "", kz: "" },
  source: { name: { ru: "", kz: "" }, date: "2026" },
};

describe("scooter zones", () => {
  it("draws zones from the sidewalk to the road", () => {
    expect(orderedZones(task).map((z) => z.id)).toEqual(["sidewalk", "bikeLane", "roadRightEdge"]);
  });

  it("right only when exactly the allowed zones are picked", () => {
    expect(checkZones(task, ["bikeLane"]).correct).toBe(true);
    expect(checkZones(task, []).correct).toBe(false);
    expect(checkZones(task, ["bikeLane", "sidewalk"]).correct).toBe(false);
    expect(checkZones(task, ["bikeLane", "sidewalk"]).zones).toEqual([
      { id: "sidewalk", allowed: false, picked: true },
      { id: "bikeLane", allowed: true, picked: true },
      { id: "roadRightEdge", allowed: false, picked: false },
    ]);
  });

  it("toggle adds / removes, kept in drawing order", () => {
    expect(toggleZone(["roadRightEdge"], "sidewalk")).toEqual(["sidewalk", "roadRightEdge"]);
    expect(toggleZone(["sidewalk", "roadRightEdge"], "sidewalk")).toEqual(["roadRightEdge"]);
  });

  it("every sample task is solvable and the unit is the scooter category", () => {
    for (const t of almaty.scooterTasks) {
      const allowed = t.zones.filter((z) => z.allowed).map((z) => z.id);
      expect(checkZones(t, allowed).correct).toBe(true);
    }
    expect(SCOOTER_UNIT).toBe("almaty:scooters2026");
  });
});
