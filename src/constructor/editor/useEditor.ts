// React wrapper around the pure editor reducer: initial scene, session persistence, keyboard shortcuts.
import { useEffect, useReducer } from "react";
import { decodeScene, encodeScene } from "../model/encode.ts";
import { presetById, PRESETS } from "../model/presets.ts";
import type { ConstructorScene } from "../model/scene.ts";
import { editorReducer, initEditor, type EditorAction, type EditorState } from "./editorState.ts";

/** The scene being edited survives navigation within the session (e.g. going to «Решить» and back). */
export const SESSION_KEY = "jolready:builder";

export function loadSessionScene(): ConstructorScene | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? decodeScene(raw) : null;
  } catch {
    return null;
  }
}

export function saveSessionScene(scene: ConstructorScene) {
  try {
    sessionStorage.setItem(SESSION_KEY, encodeScene(scene));
  } catch {
    // storage full or blocked: editing still works
  }
}

/** Which scene the editor opens with: a shared link, then ?preset=, then the last scene of this session, then the default preset. */
export function initialScene(params: URLSearchParams): ConstructorScene {
  const shared = params.get("s");
  const fromLink = shared ? decodeScene(shared) : null;
  if (fromLink) return fromLink;
  const preset = presetById(params.get("preset") ?? "");
  if (preset) return preset.scene;
  return loadSessionScene() ?? (presetById("mainTurn") ?? PRESETS[0]).scene;
}

const isTyping = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable);

export function useEditor(params: URLSearchParams): [EditorState, (a: EditorAction) => void] {
  const [state, dispatch] = useReducer(editorReducer, params, (p) => initEditor(initialScene(p)));

  useEffect(() => saveSessionScene(state.scene), [state.scene]);

  // Ctrl/⌘+Z undo · Ctrl/⌘+Shift+Z or Ctrl+Y redo · Delete removes the selected participant · Esc deselects.
  const selected = state.selection?.kind === "participant" ? state.selection.id : null;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e.target)) return;
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      if (mod && key === "z") {
        e.preventDefault();
        dispatch({ type: e.shiftKey ? "redo" : "undo" });
      } else if (mod && key === "y") {
        e.preventDefault();
        dispatch({ type: "redo" });
      } else if ((e.key === "Delete" || e.key === "Backspace") && selected) {
        e.preventDefault();
        dispatch({ type: "remove", id: selected });
      } else if (e.key === "Escape") {
        dispatch({ type: "select", selection: null });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected]);

  return [state, dispatch];
}
