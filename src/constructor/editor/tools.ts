// Palette tools → editor actions. A tool is either "add a participant" or "regulate an approach".
// Used by palette clicks (target = the selected approach) and by drag & drop onto an approach.
import { controlAt, hasCrosswalk, leftOf, presentApproaches, type Approach, type ConstructorScene } from "../model/scene.ts";
import type { CanvasSelection } from "../render/ConstructorCanvas.tsx";
import type { EditorAction } from "./editorState.ts";
import type { AddKind } from "./operations.ts";

export type RegulationTool = "main" | "yield" | "stop" | "plate" | "light" | "crosswalk";
export type Tool = { type: "add"; kind: AddKind } | { type: "regulate"; tool: RegulationTool };

/** MIME type for palette drag & drop. */
export const DRAG_MIME = "application/x-jolready-tool";

export const encodeTool = (tool: Tool) => JSON.stringify(tool);

export function decodeTool(raw: string): Tool | null {
  try {
    const t = JSON.parse(raw) as Tool;
    if (t?.type === "add" && ["car", "me", "emergency", "pedestrian"].includes(t.kind)) return t;
    if (t?.type === "regulate" && ["main", "yield", "stop", "plate", "light", "crosswalk"].includes(t.tool)) return t;
  } catch {
    // not ours
  }
  return null;
}

/** The approach a regulation tool applies to: the selected approach, or the selected participant's approach. */
export function targetSide(scene: ConstructorScene, selection: CanvasSelection): Approach | undefined {
  if (!selection) return undefined;
  if (selection.kind === "approach") return selection.side;
  const p = scene.participants.find((x) => x.id === selection.id);
  if (!p) return undefined;
  return p.kind === "pedestrian" ? p.crosswalk : p.from;
}

export function regulationAction(scene: ConstructorScene, side: Approach, tool: RegulationTool): EditorAction {
  switch (tool) {
    case "main":
    case "yield":
    case "stop":
      return { type: "setControl", side, control: { kind: "sign", sign: tool } };
    case "plate": {
      // Plate 7.13 on a main-road sign: the main road turns to the left side by default (changeable in the panel).
      const others = presentApproaches(scene.layout).filter((a) => a !== side);
      const to = others.includes(leftOf(side)) ? leftOf(side) : others[0];
      return { type: "setControl", side, control: { kind: "sign", sign: "main", mainDirection: [side, to] } };
    }
    case "light": {
      const c = controlAt(scene, side);
      return { type: "setControl", side, control: c.kind === "light" ? c : { kind: "light", state: "green" } };
    }
    case "crosswalk":
      return { type: "setCrosswalk", side, on: !hasCrosswalk(scene, side) };
  }
}

/** Action for a tool dropped on (or applied to) `side`. */
export function toolAction(scene: ConstructorScene, side: Approach, tool: Tool): EditorAction {
  return tool.type === "add" ? { type: "add", kind: tool.kind, side } : regulationAction(scene, side, tool.tool);
}
