import type { ComponentType } from "react";
import type { ConstructorScene, Participant } from "../../model/scene.ts";
import type { EditorAction } from "../editorState.ts";
import PedestrianPanel from "./PedestrianPanel.tsx";
import UnsupportedPanel from "./UnsupportedPanel.tsx";
import VehiclePanel from "./VehiclePanel.tsx";

export type PanelProps<P> = { scene: ConstructorScene; p: P; dispatch: (a: EditorAction) => void };

/**
 * Properties panel per participant kind, built from the standard fields in ../fields.tsx. It lives in the editor,
 * not in render/registry.ts, so the render layer never depends on the editor (each layer only knows the one below).
 * A new kind adds one line here.
 */
export const PANELS: { [K in Participant["kind"]]: ComponentType<PanelProps<Extract<Participant, { kind: K }>>> } = {
  car: VehiclePanel,
  emergency: VehiclePanel,
  pedestrian: PedestrianPanel,
  bus: UnsupportedPanel,
  scooter: UnsupportedPanel,
};
