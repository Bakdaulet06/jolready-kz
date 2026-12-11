// Element registry: one entry per participant kind. The canvas, the player and (later) the editor only go through
// this table, so a new kind (tram…) = a union member in scene.ts + an entry here + a solver rule.
// Vehicle bodies other than car / emergency come from the shared registry in components/scene/elements.
// The editor adds `Panel` (properties built from segmented / toggle / select fields) to each entry.
import type { ComponentType } from "react";
import type { Approach, Participant } from "../model/scene.ts";
import { pedestrianPath, vehiclePath, type CanvasGeometry, type Vec } from "./geometry.ts";
import { VehicleElement } from "./elements/Car.tsx";
import { PedestrianElement } from "./elements/Pedestrian.tsx";
import { SharedVehicleElement } from "./elements/SharedVehicle.tsx";
import type { ElementProps } from "./types.ts";

type Kind = Participant["kind"];
type Of<K extends Kind> = Extract<Participant, { kind: K }>;

export type ElementDef<K extends Kind> = {
  Render: ComponentType<ElementProps<Of<K>>>;
  /** A new participant of this kind at `side` (approach for vehicles, crosswalk for pedestrians). */
  defaults(id: string, side: Approach): Of<K>;
  /** Path as a polyline from the waiting spot; `runOut` = how far past the junction (vehicles). */
  path(g: CanvasGeometry, p: Of<K>, runOut?: number): Vec[];
};

export const REGISTRY: { [K in Kind]: ElementDef<K> } = {
  car: {
    Render: VehicleElement,
    defaults: (id, side) => ({ id, kind: "car", from: side, lane: 1, maneuver: "straight", label: id }),
    path: vehiclePath,
  },
  emergency: {
    Render: VehicleElement,
    defaults: (id, side) => ({ id, kind: "emergency", from: side, lane: 1, maneuver: "straight", siren: true, label: id }),
    path: vehiclePath,
  },
  pedestrian: {
    Render: PedestrianElement,
    defaults: (id, side) => ({ id, kind: "pedestrian", crosswalk: side, direction: "cw" }),
    path: (g, p) => pedestrianPath(g, p),
  },
  // Shared bodies from components/scene/elements. Not in the palette yet; the solver answers «unsupported».
  bus: {
    Render: SharedVehicleElement,
    defaults: (id, side) => ({ id, kind: "bus", from: side, lane: 1, maneuver: "straight", label: id }),
    path: vehiclePath,
  },
  scooter: {
    Render: SharedVehicleElement,
    defaults: (id, side) => ({ id, kind: "scooter", from: side, lane: 1, maneuver: "straight", label: id }),
    path: vehiclePath,
  },
};

/** Type-safe lookup for a participant of unknown kind. */
export function elementFor<P extends Participant>(p: P): ElementDef<P["kind"]> {
  return REGISTRY[p.kind] as unknown as ElementDef<P["kind"]>;
}

export function pathOf(g: CanvasGeometry, p: Participant, runOut?: number): Vec[] {
  return (elementFor(p).path as (g: CanvasGeometry, p: Participant, runOut?: number) => Vec[])(g, p, runOut);
}
