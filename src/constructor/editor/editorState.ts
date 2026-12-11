// Editor state: the scene, what's selected, and an undo/redo history of scenes. Pure reducer, no React.
// Selection is not part of the history; after undo/redo it is kept if the selected thing still exists.
import type { Approach, ConstructorScene, Control } from "../model/scene.ts";
import type { CanvasSelection } from "../render/ConstructorCanvas.tsx";
import {
  addParticipant,
  clearScene,
  defaultSide,
  removeParticipant,
  rotateT,
  setControl,
  setCrosswalk,
  setLanes,
  setLayoutType,
  updatePedestrian,
  updateVehicle,
  type AddKind,
  type PedestrianPatch,
  type VehiclePatch,
} from "./operations.ts";

export const HISTORY_LIMIT = 100;

export type EditorState = {
  scene: ConstructorScene;
  selection: CanvasSelection;
  past: ConstructorScene[];
  future: ConstructorScene[];
};

export type EditorAction =
  | { type: "load"; scene: ConstructorScene }
  | { type: "select"; selection: CanvasSelection }
  | { type: "add"; kind: AddKind; side?: Approach }
  | { type: "updateVehicle"; id: string; patch: VehiclePatch }
  | { type: "updatePedestrian"; id: string; patch: PedestrianPatch }
  | { type: "remove"; id: string }
  | { type: "setControl"; side: Approach; control: Control }
  | { type: "setCrosswalk"; side: Approach; on: boolean }
  | { type: "setLanes"; side: Approach; lanes: number }
  | { type: "setLayoutType"; layoutType: "cross" | "T" }
  | { type: "rotate" }
  | { type: "clear" }
  | { type: "undo" }
  | { type: "redo" };

export const initEditor = (scene: ConstructorScene): EditorState => ({ scene, selection: null, past: [], future: [] });

/** Keeps the selection only if what it points to is still in the scene. */
function keepSelection(scene: ConstructorScene, selection: CanvasSelection): CanvasSelection {
  if (!selection) return null;
  if (selection.kind === "participant") return scene.participants.some((p) => p.id === selection.id) ? selection : null;
  return selection;
}

/** Records `scene` as the new state (no history entry when nothing changed). */
function commit(state: EditorState, scene: ConstructorScene, selection: CanvasSelection = state.selection): EditorState {
  if (scene === state.scene) return { ...state, selection: keepSelection(scene, selection) };
  return {
    scene,
    selection: keepSelection(scene, selection),
    past: [...state.past, state.scene].slice(-HISTORY_LIMIT),
    future: [],
  };
}

export function editorReducer(state: EditorState, action: EditorAction): EditorState {
  const { scene } = state;
  switch (action.type) {
    case "load":
      return commit(state, action.scene, null);
    case "select":
      return { ...state, selection: action.selection };
    case "add": {
      const side = action.side ?? (state.selection?.kind === "approach" ? state.selection.side : undefined) ?? defaultSide(scene, action.kind);
      if (!side) return state;
      const result = addParticipant(scene, action.kind, side);
      return commit(state, result.scene, result.select ? { kind: "participant", id: result.select } : state.selection);
    }
    case "updateVehicle":
      return commit(state, updateVehicle(scene, action.id, action.patch));
    case "updatePedestrian":
      return commit(state, updatePedestrian(scene, action.id, action.patch));
    case "remove":
      return commit(state, removeParticipant(scene, action.id), null);
    case "setControl":
      return commit(state, setControl(scene, action.side, action.control));
    case "setCrosswalk":
      return commit(state, setCrosswalk(scene, action.side, action.on));
    case "setLanes":
      return commit(state, setLanes(scene, action.side, action.lanes));
    case "setLayoutType":
      return commit(state, setLayoutType(scene, action.layoutType), null);
    case "rotate":
      return commit(state, rotateT(scene), null);
    case "clear":
      return commit(state, clearScene(scene), null);
    case "undo": {
      const prev = state.past.at(-1);
      if (!prev) return state;
      return { scene: prev, selection: keepSelection(prev, state.selection), past: state.past.slice(0, -1), future: [scene, ...state.future] };
    }
    case "redo": {
      const next = state.future[0];
      if (!next) return state;
      return { scene: next, selection: keepSelection(next, state.selection), past: [...state.past, scene], future: state.future.slice(1) };
    }
  }
}
