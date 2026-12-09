// Ready-made situations for the «Готовые примеры» list. Each one is a normal scene — nothing here is
// special-cased by the solver. Their expected orders are also solver fixtures.
import type { L10n, RealPlace } from "../../types.ts";
import { scenarioById } from "../../data/index.ts";
import { SCENE_VERSION, canonical, type ConstructorScene } from "./scene.ts";

export type Preset = { id: string; title: L10n; scene: ConstructorScene; real?: RealPlace };

const ABAY_DOSTYK = scenarioById("almaty-abay-dostyk")?.real;

export const PRESETS: Preset[] = [
  {
    id: "equal",
    title: { ru: "Равнозначный перекрёсток", kz: "Тең маңызды қиылыс" },
    scene: {
      version: SCENE_VERSION,
      layout: { type: "cross", rotation: 0, lanes: {} },
      approaches: {},
      participants: [
        { id: "A", kind: "car", from: "S", lane: 1, maneuver: "straight", isMe: true, label: "A" },
        { id: "B", kind: "car", from: "E", lane: 1, maneuver: "straight", label: "B" },
      ],
    },
  },
  {
    // Main road bends S ↔ E (plate 7.13). A and B are both on it: among themselves the right-hand rule applies.
    id: "mainTurn",
    title: { ru: "Главная поворачивает", kz: "Басты жол бұрылады" },
    scene: {
      version: SCENE_VERSION,
      layout: { type: "cross", rotation: 0, lanes: {} },
      approaches: {
        N: { control: { kind: "sign", sign: "yield" } },
        E: { control: { kind: "sign", sign: "main", mainDirection: ["S", "E"] } },
        S: { control: { kind: "sign", sign: "main", mainDirection: ["S", "E"] } },
        W: { control: { kind: "sign", sign: "yield" } },
      },
      participants: [
        { id: "A", kind: "car", from: "S", lane: 1, maneuver: "left", isMe: true, label: "A" },
        { id: "B", kind: "car", from: "E", lane: 1, maneuver: "straight", label: "B" },
        { id: "C", kind: "car", from: "W", lane: 1, maneuver: "straight", label: "C" },
      ],
    },
  },
  {
    id: "greenLeft",
    title: { ru: "Поворот налево на зелёный", kz: "Жасылда солға бұрылу" },
    scene: {
      version: SCENE_VERSION,
      layout: { type: "cross", rotation: 0, lanes: {} },
      approaches: {
        N: { control: { kind: "light", state: "green" } },
        E: { control: { kind: "light", state: "red" } },
        S: { control: { kind: "light", state: "green" } },
        W: { control: { kind: "light", state: "red" } },
      },
      participants: [
        { id: "A", kind: "car", from: "S", lane: 1, maneuver: "left", isMe: true, label: "A" },
        { id: "B", kind: "car", from: "N", lane: 1, maneuver: "straight", label: "B" },
        { id: "C", kind: "car", from: "W", lane: 1, maneuver: "right", label: "C" },
      ],
    },
  },
  {
    id: "emergency",
    title: { ru: "Спецмашина", kz: "Арнайы көлік" },
    scene: {
      version: SCENE_VERSION,
      layout: { type: "cross", rotation: 0, lanes: {} },
      approaches: {},
      participants: [
        { id: "A", kind: "car", from: "S", lane: 1, maneuver: "straight", isMe: true, label: "A" },
        { id: "B", kind: "emergency", from: "W", lane: 1, maneuver: "straight", siren: true, label: "B" },
        { id: "C", kind: "car", from: "N", lane: 1, maneuver: "right", label: "C" },
      ],
    },
  },
  {
    id: "pedestrian",
    title: { ru: "Пешеход на переходе", kz: "Өткелдегі жаяу жүргінші" },
    scene: {
      version: SCENE_VERSION,
      layout: { type: "cross", rotation: 0, lanes: {} },
      approaches: { E: { control: { kind: "none" }, crosswalk: true } },
      participants: [
        { id: "A", kind: "car", from: "S", lane: 1, maneuver: "right", isMe: true, label: "A" },
        { id: "B", kind: "car", from: "N", lane: 1, maneuver: "straight", label: "B" },
        { id: "P-E", kind: "pedestrian", crosswalk: "E", direction: "cw" },
      ],
    },
  },
  {
    id: "abay-dostyk",
    title: { ru: "пр. Абая × пр. Достык", kz: "Абай даңғ. × Достық даңғ." },
    real: ABAY_DOSTYK,
    scene: {
      version: SCENE_VERSION,
      layout: { type: "cross", rotation: 0, lanes: { N: 2, E: 2, S: 2, W: 2 } },
      approaches: {
        N: { control: { kind: "light", state: "green" } },
        E: { control: { kind: "light", state: "red" } },
        S: { control: { kind: "light", state: "green" } },
        W: { control: { kind: "light", state: "red" }, crosswalk: true },
      },
      participants: [
        { id: "A", kind: "car", from: "S", lane: 1, maneuver: "left", isMe: true, label: "A" },
        { id: "B", kind: "car", from: "N", lane: 1, maneuver: "straight", label: "B" },
        { id: "C", kind: "car", from: "N", lane: 2, maneuver: "right", label: "C" },
        { id: "D", kind: "car", from: "E", lane: 1, maneuver: "straight", label: "D" },
        { id: "P-W", kind: "pedestrian", crosswalk: "W", direction: "cw" },
      ],
    },
  },
];

export const presetById = (id: string) => PRESETS.find((p) => p.id === id);

/** JSON with object keys sorted, so key order (e.g. of a decoded scene) doesn't matter. */
const stable = (v: unknown): string =>
  Array.isArray(v)
    ? `[${v.map(stable).join(",")}]`
    : v && typeof v === "object"
      ? `{${Object.keys(v)
          .sort()
          .map((k) => `${JSON.stringify(k)}:${stable((v as Record<string, unknown>)[k])}`)
          .join(",")}}`
      : JSON.stringify(v);

export const sameScene = (a: ConstructorScene, b: ConstructorScene) => stable(canonical(a)) === stable(canonical(b));

/** The preset this scene is exactly (defaults aside), if any — to name it in the palette and the share dialog. */
export const matchPreset = (scene: ConstructorScene): Preset | undefined => PRESETS.find((p) => sameScene(p.scene, scene));
