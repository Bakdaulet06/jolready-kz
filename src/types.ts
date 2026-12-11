// All shared types for JolReady KZ v2. Every field of content/TEMPLATES.md and
// content/REFERENCE_TEMPLATES.md has a place here (the template label is in the comment).
// Conventions:
// - "Пункт ПДД"  → `rule: string`, the display text ("SAMPLE п. 13.12").
// - "Штраф: __ МРП, ст. __ КоАП" → `fineId`, a link into ref/fines.json (amounts live in one place).
// - Lists written separately in RU and KZ → `L10n[]`, paired by position.
// - Every content item may carry `sample: true` (placeholder) and `verify: true` (the team wrote ПРОВЕРИТЬ).

export type Lang = "ru" | "kz";

/** Every user-facing content string is localized. Missing Kazakh → "[KZ] " + Russian. */
export type L10n = { ru: string; kz: string };

type ContentFlags = { sample?: boolean; verify?: boolean };

/** Compass side of the scene (N = top of the SVG). Template: Север / Юг / Запад / Восток. */
export type Side = "N" | "S" | "E" | "W";

// ---------- Scenes ----------

/**
 * Scene conventions (the renderer relies on these):
 * - "cross": NS road × EW road. "T": one through road + a stem; `closed` is the side with no road
 *   (default "N": EW through road, stem going S). "straight": one road, no junction.
 * - `SceneRoad.lanes` = total lanes on the road, both directions together (2 = one lane each way).
 * - `at: Side` on signs, lights and crosswalks = the approach from that side.
 * - `SceneCar.lane` = lane number in the car's own direction, 1 = leftmost (next to the centre line).
 *
 * Template "Въезды" → per side: нет = `closed` (T junction) · главная дорога = sign mainRoad ·
 * уступите дорогу = giveWay · стоп = stop · светофор зелёный / красный = `light`.
 * Template "Машины: A (ВЫ) — с юга, налево" → car { label: "A", from: "S", turn: "left", isPlayer: true }.
 */
export type SceneLayout = "cross" | "T" | "straight";

export type SceneRoad = { id: string; dir: "NS" | "EW"; lanes: number; main?: boolean };

export type SignKind = "mainRoad" | "giveWay" | "stop" | "noEntry";
export type SceneSign = { kind: SignKind; at: Side };

export type LightState = "red" | "yellow" | "green";
export type SceneLight = { at: Side; state: LightState };

export type Turn = "straight" | "left" | "right";

/** Vehicle kinds drawn in scenes. Each is registered once in components/scene/elements/registry.ts. */
export type VehicleKind = "car" | "bus" | "scooter";

export type SceneCar = {
  id: string;
  from: Side;
  turn: Turn;
  lane?: number;
  /** Default "car". */
  kind?: VehicleKind;
  /** Scooters only: rides on this strip beside the road (on the right of `from`) instead of in a lane. */
  place?: "bikePath" | "sidewalk";
  /** Starts in this courtyard exit (id from `Scene.courtyards`) and joins the road: right = same way as traffic from `from`, left = across to the far side. */
  courtyard?: string;
  /** Optional: the design draws every car white and the player's car yellow. */
  color?: string;
  isPlayer?: boolean;
  label: string;
};

export type StripKind = "brtLane" | "bikeLane" | "bikePath" | "sidewalk";

/**
 * A strip along the road for traffic coming from `at`.
 * - brtLane / bikeLane mark an existing lane of that direction (`lane`, default = the rightmost one).
 * - bikePath / sidewalk are drawn beside the roadway, on the driver's right.
 */
export type SceneStrip = { kind: StripKind; at: Side; lane?: number };

/** Driveway from a courtyard, on the right side of the road for traffic from `at`, `along` px out from the junction edge. */
export type SceneCourtyard = { id: string; at: Side; along: number };

export type SceneLane = { id: string; label: L10n };

/** Zebra crossing on the approach from `at`; `pedestrian: true` draws someone on it. */
export type SceneCrosswalk = { at: Side; pedestrian?: boolean };

export type Scene = {
  layout: SceneLayout;
  /** T junction only: the side with no road (template "Въезд: нет"). Default "N". */
  closed?: Side;
  roads: SceneRoad[];
  signs: SceneSign[];
  light?: SceneLight[];
  cars: SceneCar[];
  /** Selectable lanes for "lane" scenarios, left to right. */
  lanes?: SceneLane[];
  crosswalks?: SceneCrosswalk[];
  strips?: SceneStrip[];
  courtyards?: SceneCourtyard[];
};

// ---------- Scenarios (template «Ситуация») ----------

export type ScenarioType = "order" | "lane" | "stopgo"; // Вид: Порядок проезда / Выбор полосы / Стоп или ехать

export type ScenarioAnswer =
  | { type: "order"; order: string[] } // "B → A → C": car ids in passing order
  | { type: "lane"; laneId: string } // "полоса 2"
  | { type: "stopgo"; action: "stop" | "go" }; // "стоп"

/** Реальное место: "Алматы, __ × __" (coordinates are looked up on import). */
export type RealPlace = { place: L10n; lat: number; lng: number };

export type Scenario = ContentFlags & {
  id: string;
  title: L10n; // Название
  prompt: L10n; // Задание
  type: ScenarioType; // Вид
  real?: RealPlace; // Реальное место
  scene: Scene; // Перекрёсток + Въезды + Машины
  answer: ScenarioAnswer; // Правильный ответ
  wrongAnimation?: "collision" | "nearMiss";
  explanation: L10n; // Объяснение
  rule: string; // Пункт ПДД
  fineId?: string; // Штраф
  risk: L10n; // Риск
};

// ---------- Course (TEMPLATES.md) ----------

export type TheoryCard = {
  title: L10n; // Заголовок
  text: L10n; // Текст (до 60 слов)
  image?: string; // Картинка: описание словами или файл / нет
  scene?: Scene; // optional drawn picture instead of an image
  rule?: string; // shown on the card (design); falls back to the step's rules
  takeaway?: L10n; // "Главное запомнить" box on the card (design)
};

export type TheoryStep = ContentFlags & {
  id: string;
  type: "theory";
  title: L10n;
  cards: TheoryCard[]; // КАРТОЧКА 1…5
  keyPoints: L10n[]; // ГЛАВНОЕ ЗАПОМНИТЬ
  rules: string[]; // ПУНКТЫ ПДД
};

export type TrueFalseStep = ContentFlags & {
  id: string;
  type: "truefalse";
  statement: L10n; // Утверждение
  answer: boolean; // Ответ: Верно / Неверно
  explanation: L10n;
  rule: string;
};

export type McqStep = ContentFlags & {
  id: string;
  type: "mcq";
  question: L10n; // Вопрос
  options: L10n[]; // Варианты A) B) C) D)
  correct: number; // Правильный: letter → 0-based index
  explanation: L10n;
  rule: string;
  fineId?: string; // Штраф / нет
};

export type SignMatchPair = {
  signId: string; // "Знак 2.4" → "sign-2.4"
  meaning: L10n; // значение RU / KZ
  /** Shape description shown next to the picture instead of the sign's name (design), e.g. "Перевёрнутый треугольник". */
  label?: L10n;
};

export type SignMatchStep = ContentFlags & { id: string; type: "signMatch"; pairs: SignMatchPair[] };

export type SpotViolatorStep = ContentFlags & {
  id: string;
  type: "spotViolator";
  prompt: L10n; // Задание
  scene: Scene; // Перекрёсток + Въезды + Машины
  violator: string; // Нарушитель (car id)
  explanation: L10n;
  rule: string;
  fineId?: string;
};

export type FineStep = ContentFlags & {
  id: string;
  type: "fine";
  violation: L10n; // Нарушение
  optionsMrp: number[]; // Варианты
  correctMrp: number; // Правильный
  article: string; // Статья КоАП
  explanation: L10n;
};

export type ScenarioStep = ContentFlags & { id: string; type: "scenario"; scenarioId: string };

export type QuickQuestion = McqStep | TrueFalseStep;

export type FinalRoundStep = ContentFlags & {
  id: string;
  type: "finalRound";
  questions: QuickQuestion[]; // 5 вопросов «Выбор ответа» / «Верно/Неверно»
};

export type Step =
  | TheoryStep
  | TrueFalseStep
  | McqStep
  | SignMatchStep
  | SpotViolatorStep
  | FineStep
  | ScenarioStep
  | FinalRoundStep;

export type StepType = Step["type"];

export type Lesson = ContentFlags & {
  id: string; // "2.2"
  number: string; // УРОК
  title: L10n; // НАЗВАНИЕ
  steps: Step[];
};

export type Module = ContentFlags & {
  id: string; // "2"
  number: number;
  title: L10n;
  /** Subtitle in the step header, e.g. "Раздел 13 ПДД РК" (design). */
  caption?: L10n;
  lessons: Lesson[];
  test: Step[]; // КОНТРОЛЬНАЯ: 10 заданий, ids "2.test.1"
};

export type Course = { modules: Module[] };

// ---------- Reference (REFERENCE_TEMPLATES.md) ----------

export type SignGroup = "warning" | "priority" | "prohibitory" | "mandatory" | "special" | "info" | "service" | "plates";

export type RefSign = ContentFlags & {
  id: string; // sign-2.4
  number: string; // Номер
  name: L10n; // Название
  group: SignGroup; // Группа
  image?: string; // Картинка: file in public/signs/
  meaning: L10n; // Значение
  howTo: L10n[]; // Как применять
  exceptions?: L10n; // Исключения / нет
  rule: string; // Пункт ПДД
  relatedRule?: string; // rule id for the link next to the fine (design)
  fineId?: string; // Штраф / нет
  confuseWith: string[]; // Не путать с: sign ids
  practice?: string; // Потренироваться: step id "2.2.3"
};

export type RefMarking = ContentFlags & {
  id: string; // mark-1.1
  number: string;
  name: L10n;
  kind: "horizontal" | "vertical"; // Вид
  image?: string;
  meaning: L10n;
  crossable: { value: "yes" | "no" | "conditional"; note?: L10n }; // Можно пересекать: Да / Нет / Только в случаях…
  howTo: L10n[];
  rule: string;
  relatedRule?: string;
  fineId?: string;
  confuseWith: string[]; // mark ids
  practice?: string;
};

export type RefSignal = ContentFlags & {
  id: string; // signal-green-arrow
  name: L10n;
  kind: "light" | "arrow" | "gesture" | "pedestrianLight"; // Светофор / Стрелка / Жест регулировщика / Пешеходный светофор
  image?: string; // описание или файл
  driver: L10n[]; // Что означает для водителя (the design shows it as a list)
  pedestrian?: L10n; // Что означает для пешехода / нет
  commonMistake?: L10n; // Частая ошибка / нет
  rule: string;
  relatedRule?: string;
  fineId?: string;
  practice?: string;
};

export type RuleTopic = "intersections" | "overtaking" | "speed" | "parking" | "pedestrians" | "railway" | "general";

export type RefRule = ContentFlags & {
  id: string; // rule-58
  topic: RuleTopic; // Тема
  number: string; // Пункт ПДД
  title: L10n; // Заголовок
  plain: L10n; // Простыми словами
  official: L10n; // Официальный текст
  mistakes: L10n[]; // Частые ошибки
  signs: string[]; // Связанные знаки
  terms: string[]; // Связанные термины
  fineId?: string; // Штраф
  practice?: string; // Потренироваться
};

export type RefFine = ContentFlags & {
  id: string; // fine-594-2
  violation: L10n; // Нарушение
  topic: string; // Тема (open list; label from i18n "refTopic.<id>")
  article: string; // Статья КоАП: "ст. 594, ч. 2"
  mrp?: number; // Сумма (tenge are always computed: mrp × MRP_KZT)
  penalty?: L10n; // when the punishment is not money, e.g. "Лишение прав на 6 мес."
  repeat?: { mrp?: number; text?: L10n }; // Повторно в течение года / нет
  otherConsequences?: L10n; // Другие последствия / нет
  relatedRule: string; // Связанное правило
};

export type RefTerm = ContentFlags & {
  id: string; // term-glavnaya-doroga
  term: L10n; // Термин
  plain: L10n; // Простыми словами
  official: L10n; // Официальное определение
  example: L10n; // Пример
  signs: string[]; // Связанные знаки
  rules: string[]; // Связанные правила
};

export type RefDtp = ContentFlags & {
  id: string; // dtp-bez-postradavshih
  title: L10n; // Название
  steps: { action: L10n; note?: L10n }[]; // Шаги + Пояснение
  dont: L10n[]; // Чего нельзя делать
  rule: string; // Пункт ПДД
  fineId?: string; // Штраф за нарушение порядка / нет
};

export type Reference = {
  signs: RefSign[];
  markings: RefMarking[];
  signals: RefSignal[];
  rules: RefRule[];
  fines: RefFine[];
  terms: RefTerm[];
  dtp: RefDtp[];
};

// ---------- Almaty section ----------

export type AlmatyCategory = "maneuvers" | "brtOneWay" | "scooters2026" | "intersections";

/** Where a number comes from. REQUIRED on every statistic shown in the UI (Facts rule). */
export type Source = { name: L10n; date: string /* "2026" or "2026-08-25" */; url?: string };

/** Home screen card. */
export type CityStat = ContentFlags & { id: string; value: string; label: L10n; source: Source };

/** Map filter ids for causes (design: Манёвры / Встречная / Пешеходы / Самокаты). */
export type CauseTag = "maneuvers" | "oncoming" | "pedestrians" | "scooters";

export type Hotspot = ContentFlags & {
  id: string;
  name: L10n;
  lat: number;
  lng: number;
  district?: L10n;
  stats: { accidents: number; deaths: number; injured: number; period: L10n; source: Source };
  /** `share` only if the source gives it. */
  causes: { label: L10n; share?: number; tag?: CauseTag }[];
  typicalSituation: L10n;
  /** «Тренировать эту зону»: ids in almaty/scenarios.json. */
  scenarioIds: string[];
  /** true until replaced with sourced data: the UI shows «ДЕМО-данные». */
  demo?: boolean;
};

export type Action = "brake" | "yield" | "changeLane" | "proceed" | "stop" | "wait";
export type OutcomeAnimation = "collision" | "nearMiss" | "safe";

export type AlmatyScenario = ContentFlags & {
  id: string;
  category: AlmatyCategory;
  hotspotId?: string;
  place?: L10n;
  scene: Scene;
  prompt: L10n;
  /** Line under the prompt (design: «Полоса BRT справа, автобус догоняет сзади»). */
  context?: L10n;
  /** 7–10 s. */
  timerSec: number;
  /** Buttons shown (usually 4). */
  actions: Action[];
  /** Small text under each action button (design: «Пропустить автобус»). */
  actionHints?: Partial<Record<Action, L10n>>;
  correct: Action;
  outcomes: Partial<Record<Action, { animation?: OutcomeAnimation; text: L10n }>>;
  /** Target lane of the player for the "changeLane" animation. Required when "changeLane" is offered. */
  changeLaneTo?: number;
  explanation: L10n;
  ruleId: string;
  fineId?: string;
  /** «Чем обычно заканчивается». */
  consequence: L10n;
  /** Assessment forms; omit for training-only. */
  set?: "A" | "B";
};

export type ScooterZoneId = "sidewalk" | "bikePath" | "bikeLane" | "roadRightEdge";

export type ScooterZoneTask = ContentFlags & {
  id: string;
  /** Short description of the street: which zones exist. */
  prompt?: L10n;
  zones: { id: ScooterZoneId; allowed: boolean; note: L10n }[];
  explanation: L10n;
  source: Source;
};

/** Rule card on «Самокаты 2026». `icon` = Material Symbols name. */
export type ScooterRule = ContentFlags & {
  id: string;
  icon: string;
  /** Icon box colour: "forbidden" = red (a ban), "allowed" = accent; omitted = neutral. */
  tone?: "forbidden" | "allowed";
  title: L10n;
  text: L10n;
  chips?: { text: L10n; highlight?: boolean }[];
  source: Source;
};

/** One statement of the System Usability Scale. The 10 items keep the standard order (odd = positive, even = negative). */
export type SusItem = ContentFlags & { id: string; text: L10n };

export type AlmatyContent = {
  cityStats: CityStat[];
  hotspots: Hotspot[];
  scenarios: AlmatyScenario[];
  scooterTasks: ScooterZoneTask[];
  scooterRules: ScooterRule[];
  sus: SusItem[];
};

// ---------- Progress ----------

export type StepProgress = {
  done: boolean;
  /** null = no right/wrong (theory). */
  correct: boolean | null;
  ts: number;
};

/** One answer that counts toward readiness. Final-round questions use "<stepId>.q<n>". */
export type Attempt = {
  stepId: string;
  moduleId: string;
  /** scenario / spotViolator = 2, everything else = 1. */
  weight: 1 | 2;
  correct: boolean;
  ts: number;
  /** true = not the first try in that session: marks the step done but doesn't count toward readiness. */
  retry?: boolean;
};

/** One answer in the Almaty trainer. `action: null` = the timer ran out (recorded as wrong, `timedOut: true`). */
export type AlmatyAnswer = {
  scenarioId: string;
  category: AlmatyCategory;
  action: Action | null;
  correct: boolean;
  /** ms from the scene being shown to the button press (or to the timeout). */
  reactionMs: number;
  timedOut: boolean;
  ts: number;
};

/** Which situations a training session draws from (trainer start screen). */
export type TrainerSet =
  | { kind: "all" }
  | { kind: "zone"; hotspotId: string }
  | { kind: "weak" }
  | { kind: "category"; category: AlmatyCategory }
  | { kind: "mistakes"; fromSession: string }
  | { kind: "assessment"; phase: AssessmentPhase };

/** Pre-test = set A, post-test = set B. */
export type AssessmentPhase = "pre" | "post";

/** Evaluation profile, asked once before the pre-test. Anonymous: `participantId` is a random UUID. */
export type Profile = {
  participantId: string;
  experience: "none" | "lt2" | "gt2";
  age: "18-24" | "25-34" | "35-49" | "50+";
  mode: "car" | "scooter" | "walk";
  ts: number;
};

/** The usability survey: 10 answers 1–5 in item order, and the computed 0–100 score. */
export type SusResult = { answers: number[]; score: number; comment?: string; ts: number };

export type TrainerSession = {
  id: string;
  set: TrainerSet;
  scenarioIds: string[];
  timer: boolean;
  answers: AlmatyAnswer[];
  startedAt: number;
  finishedAt?: number;
};

/** Almaty section progress: training sessions and the evaluation (profile, pre / post tests, survey). */
export type AlmatyProgress = {
  sessions: TrainerSession[];
  profile?: Profile;
  assessments: Partial<Record<AssessmentPhase, TrainerSession>>;
  sus?: SusResult;
};

export type StoredState = {
  lang: Lang;
  steps: Record<string, StepProgress>;
  attempts: Attempt[];
  almaty: AlmatyProgress;
};
