import { describe, expect, it } from "vitest";
import { HISTORY_LIMIT, editorReducer, initEditor, type EditorAction, type EditorState } from "../../editor/editorState.ts";
import { emptyScene } from "../../model/scene.ts";
import { PRESETS } from "../../model/presets.ts";

const run = (state: EditorState, ...actions: EditorAction[]) => actions.reduce(editorReducer, state);

describe("editor reducer", () => {
  it("adds, selects the new participant, and undoes / redoes", () => {
    let s = run(initEditor(emptyScene()), { type: "add", kind: "car", side: "S" });
    expect(s.selection).toEqual({ kind: "participant", id: "A" });
    s = run(s, { type: "add", kind: "car", side: "E" });
    expect(s.scene.participants).toHaveLength(2);
    s = run(s, { type: "undo" });
    expect(s.scene.participants.map((p) => p.id)).toEqual(["A"]);
    expect(s.selection).toBeNull(); // B is gone
    s = run(s, { type: "redo" });
    expect(s.scene.participants.map((p) => p.id)).toEqual(["A", "B"]);
    expect(s.future).toEqual([]);
  });

  it("adds to the selected approach when no side is given", () => {
    const s = run(initEditor(emptyScene()), { type: "select", selection: { kind: "approach", side: "N" } }, { type: "add", kind: "car" });
    expect(s.scene.participants[0]).toMatchObject({ from: "N" });
  });

  it("a new edit clears the redo stack", () => {
    let s = run(initEditor(emptyScene()), { type: "add", kind: "car", side: "S" }, { type: "undo" });
    expect(s.future).toHaveLength(1);
    s = run(s, { type: "add", kind: "car", side: "W" });
    expect(s.future).toEqual([]);
  });

  it("no-op edits don't create history entries", () => {
    const s = run(initEditor(emptyScene()), { type: "clear" }, { type: "rotate" }, { type: "remove", id: "nobody" });
    expect(s.past).toEqual([]);
  });

  it("loading a preset can be undone", () => {
    const s = run(initEditor(emptyScene()), { type: "load", scene: PRESETS[1].scene }, { type: "undo" });
    expect(s.scene).toEqual(emptyScene());
  });

  it("keeps at most HISTORY_LIMIT steps", () => {
    let s = initEditor(emptyScene());
    for (let i = 0; i < HISTORY_LIMIT + 10; i++) s = run(s, { type: "setLanes", side: "S", lanes: (i % 3) + 1 === 1 ? 2 : 1 });
    expect(s.past.length).toBeLessThanOrEqual(HISTORY_LIMIT);
  });

  it("clear deselects and is undoable", () => {
    let s = run(initEditor(PRESETS[0].scene), { type: "select", selection: { kind: "participant", id: "A" } }, { type: "clear" });
    expect(s.scene.participants).toEqual([]);
    expect(s.selection).toBeNull();
    s = run(s, { type: "undo" });
    expect(s.scene).toEqual(PRESETS[0].scene);
  });
});
