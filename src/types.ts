// All shared types for JolReady KZ. Keep in sync with the data model in CLAUDE.md.

export type Lang = "ru" | "kz";

/** Every user-facing content string is localized. */
export type L10n = { ru: string; kz: string };

export type TopicId = "signs" | "intersections" | "overtaking" | "pedestrians";

/** Compass side of the scene (N = top of the SVG). */
export type Side = "N" | "S" | "E" | "W";

export type Topic = {
  id: TopicId;
  title: L10n;
  icon: string;
  sample?: boolean;
};

export type Lesson = {
  topicId: TopicId;
  title: L10n;
  body: L10n[]; // paragraphs
  keyRules: L10n[];
  sample?: boolean;
};

export type QuizQuestion = {
  id: string;
  topicId: TopicId;
  question: L10n;
  image?: string;
  options: L10n[];
  correctIndex: number;
  explanation: L10n;
  rule: string; // ПДД article, e.g. "п. 13.11"
  fine?: L10n; // e.g. { ru: "5 МРП", kz: "5 АЕК" }
  risk?: L10n;
  sample?: boolean;
};

// ---------- Scenes ----------

/**
 * Scene conventions (the renderer relies on these):
 * - "cross": NS road × EW road. "T": EW through road + stem going S. "straight": one road, no junction.
 * - `SceneRoad.lanes` = total lanes on the road, both directions together (2 = one lane each way).
 * - `at: Side` on signs, lights and crosswalks = the approach from that side, i.e. it applies to
 *   traffic arriving from that side.
 * - `SceneCar.lane` = lane number in the car's own direction, 1 = leftmost (closest to centre line).
 */
export type SceneLayout = "cross" | "T" | "straight";

export type SceneRoad = { id: string; dir: "NS" | "EW"; lanes: number; main?: boolean };

export type SignKind = "mainRoad" | "giveWay" | "stop" | "noEntry";
export type SceneSign = { kind: SignKind; at: Side };

export type LightState = "red" | "yellow" | "green";
export type SceneLight = { at: Side; state: LightState };

export type Turn = "straight" | "left" | "right";
export type SceneCar = {
  id: string;
  from: Side;
  turn: Turn;
  lane?: number;
  color: string;
  isPlayer?: boolean;
  label: string;
};

export type SceneLane = { id: string; label: L10n };

/** Zebra crossing on the approach from `at`; `pedestrian: true` draws someone on it. */
export type SceneCrosswalk = { at: Side; pedestrian?: boolean };

export type Scene = {
  layout: SceneLayout;
  roads: SceneRoad[];
  signs: SceneSign[];
  light?: SceneLight[];
  cars: SceneCar[];
  lanes?: SceneLane[]; // selectable lanes for type "lane"
  crosswalks?: SceneCrosswalk[]; // addition to the CLAUDE.md model, optional
};

// ---------- Scenarios ----------

export type ScenarioType = "order" | "lane" | "stopgo";

export type ScenarioAnswer =
  | { type: "order"; order: string[] } // car ids in passing order
  | { type: "lane"; laneId: string }
  | { type: "stopgo"; action: "stop" | "go" };

export type RealPlace = { place: L10n; lat: number; lng: number };

export type Scenario = {
  id: string;
  topicId: TopicId;
  title: L10n;
  prompt: L10n;
  type: ScenarioType;
  real?: RealPlace; // present = Real Almaty scenario
  scene: Scene;
  answer: ScenarioAnswer;
  wrongAnimation?: "collision" | "nearMiss";
  explanation: L10n;
  rule: string;
  fine: L10n;
  risk: L10n;
  sample?: boolean; // true = placeholder content
};

// ---------- Progress ----------

export type Attempt = {
  itemId: string;
  kind: "quiz" | "scenario";
  topicId: TopicId;
  correct: boolean;
  ts: number;
  /** true = not the first try in that session. Retries mark steps done but don't count toward readiness. */
  retry?: boolean;
};

export type StoredState = { attempts: Attempt[]; lessonsRead: TopicId[]; lang: Lang };
