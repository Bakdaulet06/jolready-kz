// Content checks for `npm run validate` (scripts/validate-content.ts). Pure: takes the parsed JSON,
// returns issues. Errors break the app (missing fields, dead links); warnings are template guidance.
import type { AlmatyContent, Reference, Scenario, Scene, Step } from "../types.ts";

export type Issue = { level: "error" | "warning"; where: string; message: string };

export type ContentBundle = {
  course: unknown;
  scenarios: unknown;
  ref: Record<keyof Reference, unknown>;
  /** src/data/almaty/*.json (optional: checked when present). */
  almaty?: Record<keyof AlmatyContent, unknown>;
  /** File names in public/signs/, to check sign images (optional). */
  signImages?: string[];
};

type Kind = "string" | "number" | "boolean" | "l10n" | "l10n[]" | "string[]" | "object" | "array";
type Spec = Record<string, Kind | `${Kind}?`>;
type Obj = Record<string, unknown>;

const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const isL10n = (v: unknown) => isObj(v) && typeof v.ru === "string" && typeof v.kz === "string";

function kindOk(v: unknown, kind: Kind): boolean {
  switch (kind) {
    case "string":
      return typeof v === "string" && v.trim() !== "";
    case "number":
      return typeof v === "number" && Number.isFinite(v);
    case "boolean":
      return typeof v === "boolean";
    case "l10n":
      return isL10n(v);
    case "l10n[]":
      return Array.isArray(v) && v.every(isL10n);
    case "string[]":
      return Array.isArray(v) && v.every((x) => typeof x === "string");
    case "object":
      return isObj(v);
    case "array":
      return Array.isArray(v);
  }
}

// ---------- Field specs (one per template) ----------

const SPECS = {
  module: { id: "string", number: "number", title: "l10n", caption: "l10n?", lessons: "array", test: "array" },
  lesson: { id: "string", number: "string", title: "l10n", steps: "array" },
  theory: { id: "string", title: "l10n", cards: "array", keyPoints: "l10n[]", rules: "string[]" },
  card: { title: "l10n", text: "l10n", image: "string?", scene: "object?", rule: "string?", takeaway: "l10n?" },
  truefalse: { id: "string", statement: "l10n", answer: "boolean", explanation: "l10n", rule: "string" },
  mcq: { id: "string", question: "l10n", options: "l10n[]", correct: "number", explanation: "l10n", rule: "string", fineId: "string?" },
  signMatch: { id: "string", pairs: "array" },
  pair: { signId: "string", meaning: "l10n", label: "l10n?" },
  spotViolator: { id: "string", prompt: "l10n", scene: "object", violator: "string", explanation: "l10n", rule: "string", fineId: "string?" },
  fine: { id: "string", violation: "l10n", optionsMrp: "array", correctMrp: "number", article: "string", explanation: "l10n" },
  scenario: { id: "string", scenarioId: "string" },
  finalRound: { id: "string", questions: "array" },
  scenarioItem: {
    id: "string", title: "l10n", prompt: "l10n", type: "string", real: "object?", scene: "object", answer: "object",
    explanation: "l10n", rule: "string", fineId: "string?", risk: "l10n",
  },
  scene: {
    layout: "string", roads: "array", signs: "array", light: "array?", cars: "array", lanes: "array?", crosswalks: "array?",
    strips: "array?", courtyards: "array?",
  },
  car: {
    id: "string", from: "string", turn: "string", lane: "number?", label: "string", isPlayer: "boolean?",
    kind: "string?", place: "string?", courtyard: "string?",
  },
  strip: { kind: "string", at: "string", lane: "number?" },
  courtyard: { id: "string", at: "string", along: "number" },
  // Almaty
  source: { name: "l10n", date: "string", url: "string?" },
  cityStat: { id: "string", value: "string", label: "l10n", source: "object" },
  hotspot: {
    id: "string", name: "l10n", lat: "number", lng: "number", district: "l10n?", stats: "object", causes: "array",
    typicalSituation: "l10n", scenarioIds: "string[]", demo: "boolean?",
  },
  hotspotStats: { accidents: "number", deaths: "number", injured: "number", period: "l10n", source: "object" },
  cause: { label: "l10n", share: "number?", tag: "string?" },
  almatyScenario: {
    id: "string", category: "string", hotspotId: "string?", place: "l10n?", scene: "object", prompt: "l10n", context: "l10n?",
    timerSec: "number", actions: "string[]", actionHints: "object?", correct: "string", outcomes: "object", changeLaneTo: "number?",
    explanation: "l10n", ruleId: "string", fineId: "string?", consequence: "l10n", set: "string?",
  },
  outcome: { animation: "string?", text: "l10n" },
  scooterTask: { id: "string", prompt: "l10n?", zones: "array", explanation: "l10n", source: "object" },
  zone: { id: "string", allowed: "boolean", note: "l10n" },
  scooterRule: { id: "string", icon: "string", tone: "string?", title: "l10n", text: "l10n", chips: "array?", source: "object" },
  chip: { text: "l10n", highlight: "boolean?" },
  susItem: { id: "string", text: "l10n" },
  sign: {
    id: "string", number: "string", name: "l10n", group: "string", image: "string?", meaning: "l10n", howTo: "l10n[]",
    exceptions: "l10n?", rule: "string", relatedRule: "string?", fineId: "string?", confuseWith: "string[]", practice: "string?",
  },
  marking: {
    id: "string", number: "string", name: "l10n", kind: "string", image: "string?", meaning: "l10n", crossable: "object",
    howTo: "l10n[]", rule: "string", relatedRule: "string?", fineId: "string?", confuseWith: "string[]", practice: "string?",
  },
  signal: {
    id: "string", name: "l10n", kind: "string", image: "string?", driver: "l10n[]", pedestrian: "l10n?", commonMistake: "l10n?",
    rule: "string", relatedRule: "string?", fineId: "string?", practice: "string?",
  },
  rule: {
    id: "string", topic: "string", number: "string", title: "l10n", plain: "l10n", official: "l10n", mistakes: "l10n[]",
    signs: "string[]", terms: "string[]", fineId: "string?", practice: "string?",
  },
  fineItem: {
    id: "string", violation: "l10n", topic: "string", article: "string", mrp: "number?", penalty: "l10n?", repeat: "object?",
    otherConsequences: "l10n?", relatedRule: "string",
  },
  term: { id: "string", term: "l10n", plain: "l10n", official: "l10n", example: "l10n", signs: "string[]", rules: "string[]" },
  dtp: { id: "string", title: "l10n", steps: "array", dont: "l10n[]", rule: "string", fineId: "string?" },
  dtpStep: { action: "l10n", note: "l10n?" },
} satisfies Record<string, Spec>;

const ENUMS = {
  layout: ["cross", "T", "straight"],
  side: ["N", "S", "E", "W"],
  turn: ["straight", "left", "right"],
  scenarioType: ["order", "lane", "stopgo"],
  signGroup: ["warning", "priority", "prohibitory", "mandatory", "special", "info", "service", "plates"],
  markingKind: ["horizontal", "vertical"],
  crossable: ["yes", "no", "conditional"],
  signalKind: ["light", "arrow", "gesture", "pedestrianLight"],
  ruleTopic: ["intersections", "overtaking", "speed", "parking", "pedestrians", "railway", "general"],
  signKind: ["mainRoad", "giveWay", "stop", "noEntry"],
  light: ["red", "yellow", "green"],
  vehicleKind: ["car", "bus", "scooter"],
  place: ["bikePath", "sidewalk"],
  stripKind: ["brtLane", "bikeLane", "bikePath", "sidewalk"],
  almatyCategory: ["maneuvers", "brtOneWay", "scooters2026", "intersections"],
  action: ["brake", "yield", "changeLane", "proceed", "stop", "wait"],
  animation: ["collision", "nearMiss", "safe"],
  set: ["A", "B"],
  zone: ["sidewalk", "bikePath", "bikeLane", "roadRightEdge"],
  causeTag: ["maneuvers", "oncoming", "pedestrians", "scooters"],
  ruleTone: ["forbidden", "allowed"],
};

const STEP_TYPES: string[] = ["theory", "truefalse", "mcq", "signMatch", "spotViolator", "fine", "scenario", "finalRound"] satisfies Step["type"][];

/** Assessment forms: scenarios per set (CLAUDE.md: pre-test = set A, post-test = set B, 10 each). */
const SET_SIZE = 10;
/** System Usability Scale: always 10 statements. */
const SUS_ITEMS = 10;
/** Rough box around Almaty, to catch swapped or mistyped coordinates. */
const ALMATY_BOX = { lat: [43.1, 43.45], lng: [76.7, 77.2] } as const;

/** Lanes per direction for traffic coming from `side` (scene roads count both directions). */
function lanesFrom(scene: Obj, side: unknown): number {
  const dir = side === "N" || side === "S" ? "NS" : "EW";
  const road = (Array.isArray(scene.roads) ? scene.roads : []).find((r: Obj) => r?.dir === dir) as Obj | undefined;
  return typeof road?.lanes === "number" ? Math.max(1, Math.floor(road.lanes / 2)) : 0;
}

const ID_PREFIX: Record<keyof Reference, string> = {
  signs: "sign-", markings: "mark-", signals: "signal-", rules: "rule-", fines: "fine-", terms: "term-", dtp: "dtp-",
};

export function validateContent(bundle: ContentBundle): Issue[] {
  const issues: Issue[] = [];
  const error = (where: string, message: string) => issues.push({ level: "error", where, message });
  const warn = (where: string, message: string) => issues.push({ level: "warning", where, message });

  /** Checks fields against a spec. Returns false when the value isn't even an object. */
  const fields = (v: unknown, spec: Spec, where: string): v is Obj => {
    if (!isObj(v)) {
      error(where, "expected an object");
      return false;
    }
    for (const [key, raw] of Object.entries(spec)) {
      const optional = raw.endsWith("?");
      const kind = raw.replace("?", "") as Kind;
      const value = v[key];
      if (value === undefined || value === null) {
        if (!optional) error(where, `missing field "${key}" (${kind})`);
      } else if (!kindOk(value, kind)) {
        error(where, `field "${key}" should be ${kind === "l10n" ? "{ ru, kz }" : kind}`);
      }
    }
    return true;
  };
  const oneOf = (value: unknown, allowed: string[], where: string, field: string) => {
    if (value !== undefined && !allowed.includes(value as string)) error(where, `${field} "${String(value)}" must be one of: ${allowed.join(", ")}`);
  };

  // Every { ru, kz } anywhere must have both texts; any string with ПРОВЕРИТЬ is flagged.
  const scanTexts = (v: unknown, where: string) => {
    if (typeof v === "string") {
      if (v.includes("ПРОВЕРИТЬ")) warn(where, `marked ПРОВЕРИТЬ: "${v.slice(0, 60)}"`);
      return;
    }
    if (Array.isArray(v)) return v.forEach((x) => scanTexts(x, where));
    if (!isObj(v)) return;
    if ("ru" in v || "kz" in v) {
      for (const lang of ["ru", "kz"] as const) {
        if (typeof v[lang] !== "string" || !(v[lang] as string).trim()) error(where, `text is missing "${lang}"`);
      }
    }
    const id = typeof v.id === "string" ? v.id : undefined;
    for (const x of Object.values(v)) scanTexts(x, id ? `${where.split(" › ")[0]} › ${id}` : where);
  };

  // ---------- Reference ----------
  const ref = bundle.ref;
  const lists: Partial<Record<keyof Reference, Obj[]>> = {};
  for (const key of Object.keys(ID_PREFIX) as (keyof Reference)[]) {
    const list = ref[key];
    if (!Array.isArray(list)) {
      error(`ref/${key}.json`, "expected an array");
      lists[key] = [];
      continue;
    }
    lists[key] = list.filter(isObj);
    const seen = new Set<string>();
    list.forEach((item, i) => {
      const id = isObj(item) && typeof item.id === "string" ? item.id : `#${i}`;
      if (seen.has(id)) error(`ref/${key}.json › ${id}`, "duplicate id");
      seen.add(id);
      if (!id.startsWith(ID_PREFIX[key])) warn(`ref/${key}.json › ${id}`, `id should start with "${ID_PREFIX[key]}"`);
    });
  }
  const ids = (key: keyof Reference) => new Set((lists[key] ?? []).map((x) => x.id as string));
  const signIds = ids("signs");
  const markIds = ids("markings");
  const ruleIds = ids("rules");
  const fineIds = ids("fines");
  const termIds = ids("terms");

  // ---------- Course ----------
  const stepIds = new Set<string>();
  const scenarioRefs: { where: string; id: string }[] = [];
  const courseOk = isObj(bundle.course) && Array.isArray(bundle.course.modules);
  if (!courseOk) error("course.json", 'expected { "modules": [...] }');
  const modules = courseOk ? ((bundle.course as Obj).modules as unknown[]) : [];

  const linkFine = (where: string, id: unknown) => {
    if (typeof id === "string" && !fineIds.has(id)) error(where, `fineId "${id}" not found in ref/fines.json`);
  };
  const linkRule = (where: string, id: unknown, field = "relatedRule") => {
    if (typeof id === "string" && !ruleIds.has(id)) error(where, `${field} "${id}" not found in ref/rules.json`);
  };
  const linkAll = (where: string, list: unknown, known: Set<string>, file: string, field: string) => {
    if (Array.isArray(list)) for (const id of list) if (!known.has(id as string)) error(where, `${field}: "${String(id)}" not found in ${file}`);
  };

  const checkScene = (scene: unknown, where: string): scene is Scene => {
    if (!fields(scene, SPECS.scene, `${where} › scene`)) return false;
    oneOf(scene.layout, ENUMS.layout, where, "scene.layout");
    if ("closed" in scene) {
      oneOf(scene.closed, ENUMS.side, where, "scene.closed");
      if (scene.layout !== "T") warn(where, 'scene.closed only applies to layout "T"');
    }
    const cars = Array.isArray(scene.cars) ? scene.cars : [];
    if (cars.length === 0) error(where, "scene has no cars");
    const carIds = new Set<string>();
    cars.forEach((car, i) => {
      if (!fields(car, SPECS.car, `${where} › car ${i + 1}`)) return;
      oneOf(car.from, ENUMS.side, where, `car ${String(car.id)} from`);
      oneOf(car.turn, ENUMS.turn, where, `car ${String(car.id)} turn`);
      if (carIds.has(car.id as string)) error(where, `duplicate car id "${String(car.id)}"`);
      carIds.add(car.id as string);
    });
    (Array.isArray(scene.signs) ? scene.signs : []).forEach((s: Obj) => {
      oneOf(s?.kind, ENUMS.signKind, where, "sign kind");
      oneOf(s?.at, ENUMS.side, where, "sign at");
    });
    (Array.isArray(scene.light) ? scene.light : []).forEach((l: Obj) => {
      oneOf(l?.state, ENUMS.light, where, "light state");
      oneOf(l?.at, ENUMS.side, where, "light at");
    });

    // Strips, courtyards, vehicle kinds (Almaty elements; optional everywhere).
    (Array.isArray(scene.strips) ? scene.strips : []).forEach((s: unknown, i: number) => {
      if (!fields(s, SPECS.strip, `${where} › strip ${i + 1}`)) return;
      oneOf(s.kind, ENUMS.stripKind, where, `strip ${i + 1} kind`);
      oneOf(s.at, ENUMS.side, where, `strip ${i + 1} at`);
      if (s.lane !== undefined) {
        const n = lanesFrom(scene, s.at);
        if (s.kind !== "brtLane" && s.kind !== "bikeLane") warn(where, `strip ${i + 1}: "lane" only applies to brtLane / bikeLane`);
        else if (!Number.isInteger(s.lane) || (s.lane as number) < 1 || (s.lane as number) > n)
          error(where, `strip ${i + 1}: lane ${String(s.lane)} does not exist (traffic from ${String(s.at)} has ${n} lane(s))`);
      }
    });
    const yardIds = new Set<string>();
    (Array.isArray(scene.courtyards) ? scene.courtyards : []).forEach((c: unknown, i: number) => {
      if (!fields(c, SPECS.courtyard, `${where} › courtyard ${i + 1}`)) return;
      oneOf(c.at, ENUMS.side, where, `courtyard ${String(c.id)} at`);
      if (yardIds.has(c.id as string)) error(where, `duplicate courtyard id "${String(c.id)}"`);
      yardIds.add(c.id as string);
    });
    cars.forEach((car: Obj) => {
      if (!isObj(car)) return;
      const id = String(car.id);
      oneOf(car.kind, ENUMS.vehicleKind, where, `car ${id} kind`);
      oneOf(car.place, ENUMS.place, where, `car ${id} place`);
      if (car.place !== undefined && car.kind !== "scooter") error(where, `car ${id}: "place" is only for kind "scooter"`);
      if (car.courtyard !== undefined && !yardIds.has(car.courtyard as string))
        error(where, `car ${id}: courtyard "${String(car.courtyard)}" is not in scene.courtyards`);
      if (car.lane !== undefined && car.place === undefined && car.courtyard === undefined) {
        const n = lanesFrom(scene, car.from);
        if (n > 0 && (!Number.isInteger(car.lane) || (car.lane as number) < 1 || (car.lane as number) > n))
          error(where, `car ${id}: lane ${String(car.lane)} does not exist (traffic from ${String(car.from)} has ${n} lane(s))`);
      }
    });
    return true;
  };

  const checkStep = (step: unknown, where: string, inRound = false) => {
    if (!isObj(step)) return error(where, "step should be an object");
    const id = typeof step.id === "string" ? step.id : "?";
    const at = `${where} › ${id}`;
    if (stepIds.has(id)) error(at, "duplicate step id");
    stepIds.add(id);
    const type = step.type as Step["type"];
    if (!STEP_TYPES.includes(type)) return error(at, `unknown step type "${String(type)}"`);
    if (inRound && type !== "mcq" && type !== "truefalse") error(at, "final-round questions must be mcq or truefalse");
    fields(step, SPECS[type as keyof typeof SPECS] as Spec, at);
    linkFine(at, step.fineId);
    switch (type) {
      case "theory":
        (Array.isArray(step.cards) ? step.cards : []).forEach((c, i) => {
          fields(c, SPECS.card, `${at} › card ${i + 1}`);
          if (isObj(c) && c.scene) checkScene(c.scene, `${at} › card ${i + 1}`);
        });
        if (Array.isArray(step.cards) && (step.cards.length < 3 || step.cards.length > 5)) warn(at, "theory should have 3–5 cards");
        break;
      case "mcq": {
        const n = Array.isArray(step.options) ? step.options.length : 0;
        if (n < 2) error(at, "mcq needs at least 2 options");
        if (!Number.isInteger(step.correct) || (step.correct as number) < 0 || (step.correct as number) >= n)
          error(at, `correct index ${String(step.correct)} is not a valid option (0–${n - 1})`);
        break;
      }
      case "signMatch": {
        const pairs = Array.isArray(step.pairs) ? step.pairs : [];
        if (pairs.length < 2) error(at, "signMatch needs at least 2 pairs");
        pairs.forEach((p, i) => {
          if (fields(p, SPECS.pair, `${at} › pair ${i + 1}`) && !signIds.has(p.signId as string))
            error(at, `signId "${String(p.signId)}" not found in ref/signs.json`);
        });
        break;
      }
      case "spotViolator":
        if (checkScene(step.scene, at) && !step.scene.cars.some((c) => c.id === step.violator))
          error(at, `violator "${String(step.violator)}" is not a car in the scene`);
        break;
      case "fine":
        if (!Array.isArray(step.optionsMrp) || !step.optionsMrp.every((x) => typeof x === "number")) error(at, "optionsMrp should be numbers");
        else if (!(step.optionsMrp as unknown[]).includes(step.correctMrp)) error(at, `correctMrp ${String(step.correctMrp)} is not one of the options`);
        break;
      case "scenario":
        if (typeof step.scenarioId === "string") scenarioRefs.push({ where: at, id: step.scenarioId });
        break;
      case "finalRound": {
        const qs = Array.isArray(step.questions) ? step.questions : [];
        if (qs.length !== 5) warn(at, `final round should have 5 questions (has ${qs.length})`);
        qs.forEach((q) => checkStep(q, at, true));
        break;
      }
    }
  };

  const moduleIds = new Set<string>();
  modules.forEach((m, mi) => {
    const where = `course.json › module ${isObj(m) ? String(m.id) : mi + 1}`;
    if (!fields(m, SPECS.module, where)) return;
    if (moduleIds.has(m.id as string)) error(where, "duplicate module id");
    moduleIds.add(m.id as string);
    (Array.isArray(m.lessons) ? m.lessons : []).forEach((l, li) => {
      const lw = `course.json › lesson ${isObj(l) ? String(l.id) : `${String(m.id)}.${li + 1}`}`;
      if (!fields(l, SPECS.lesson, lw)) return;
      const steps = Array.isArray(l.steps) ? (l.steps as Obj[]) : [];
      steps.forEach((s) => {
        checkStep(s, lw);
        if (typeof s?.id === "string" && !s.id.startsWith(`${String(l.id)}.`)) warn(`${lw} › ${s.id}`, `step id should start with "${String(l.id)}."`);
      });
      if (steps[0]?.type !== "theory") error(lw, "the first step of a lesson must be theory");
      const tasks = steps.slice(1);
      if (tasks.length < 6) warn(lw, `a lesson should have at least 6 tasks after theory (has ${tasks.length})`);
      if (new Set(tasks.map((s) => s.type)).size < 2) warn(lw, "tasks should use at least 2 different types");
      const last = steps[steps.length - 1]?.type;
      if (last !== "scenario" && last !== "finalRound") warn(lw, "a lesson should end with a scenario or a final round");
    });
    const tw = `course.json › module ${String(m.id)} test`;
    const test = Array.isArray(m.test) ? (m.test as Obj[]) : [];
    test.forEach((s) => {
      checkStep(s, tw);
      if (s?.type === "theory") error(`${tw} › ${String(s.id)}`, "a test cannot contain theory");
    });
    if (test.length !== 10) warn(tw, `the module test should have 10 tasks (has ${test.length})`);
    if (test.length && !test.some((s) => s.type === "scenario")) warn(tw, "the module test should have at least 1 scenario");
  });

  // ---------- Scenarios ----------
  const scenarioIds = new Set<string>();
  if (!Array.isArray(bundle.scenarios)) error("scenarios.json", "expected an array");
  (Array.isArray(bundle.scenarios) ? bundle.scenarios : []).forEach((s, i) => {
    const at = `scenarios.json › ${isObj(s) ? String(s.id) : `#${i}`}`;
    if (!fields(s, SPECS.scenarioItem, at)) return;
    if (scenarioIds.has(s.id as string)) error(at, "duplicate scenario id");
    scenarioIds.add(s.id as string);
    oneOf(s.type, ENUMS.scenarioType, at, "type");
    linkFine(at, s.fineId);
    if (isObj(s.real) && (typeof s.real.lat !== "number" || typeof s.real.lng !== "number" || !isL10n(s.real.place)))
      error(at, "real needs { place: { ru, kz }, lat, lng }");
    if (!checkScene(s.scene, at)) return;
    const sc = s as unknown as Scenario;
    const carIds = sc.scene.cars.map((c) => c.id);
    if (!sc.scene.cars.some((c) => c.isPlayer)) warn(at, "no car is marked as the player (ВЫ)");
    const ans = sc.answer;
    if (!isObj(ans) || ans.type !== sc.type) return error(at, `answer.type must match type "${sc.type}"`);
    if (ans.type === "order") {
      if (!Array.isArray(ans.order) || ans.order.length !== carIds.length || !carIds.every((id) => ans.order.includes(id)))
        error(at, `answer.order must list every car once (${carIds.join(", ")})`);
    } else if (ans.type === "lane") {
      if (!sc.scene.lanes?.some((l) => l.id === ans.laneId)) error(at, `answer.laneId "${ans.laneId}" is not in scene.lanes`);
    } else if (ans.action !== "stop" && ans.action !== "go") error(at, 'answer.action must be "stop" or "go"');
  });
  for (const r of scenarioRefs) if (!scenarioIds.has(r.id)) error(r.where, `scenarioId "${r.id}" not found in scenarios.json`);

  // ---------- Reference items ----------
  const practice = (at: string, v: unknown) => {
    if (typeof v === "string" && !stepIds.has(v)) error(at, `practice step "${v}" not found in course.json`);
  };
  lists.signs?.forEach((x) => {
    const at = `ref/signs.json › ${String(x.id)}`;
    fields(x, SPECS.sign, at);
    oneOf(x.group, ENUMS.signGroup, at, "group");
    linkRule(at, x.relatedRule);
    linkFine(at, x.fineId);
    linkAll(at, x.confuseWith, signIds, "ref/signs.json", "confuseWith");
    practice(at, x.practice);
    if (bundle.signImages && typeof x.image === "string" && !bundle.signImages.includes(x.image))
      warn(at, `image "${x.image}" not found in public/signs/ (a tile with the number is shown)`);
  });
  lists.markings?.forEach((x) => {
    const at = `ref/markings.json › ${String(x.id)}`;
    fields(x, SPECS.marking, at);
    oneOf(x.kind, ENUMS.markingKind, at, "kind");
    if (isObj(x.crossable)) oneOf(x.crossable.value, ENUMS.crossable, at, "crossable.value");
    linkRule(at, x.relatedRule);
    linkFine(at, x.fineId);
    linkAll(at, x.confuseWith, markIds, "ref/markings.json", "confuseWith");
    practice(at, x.practice);
  });
  lists.signals?.forEach((x) => {
    const at = `ref/signals.json › ${String(x.id)}`;
    fields(x, SPECS.signal, at);
    oneOf(x.kind, ENUMS.signalKind, at, "kind");
    linkRule(at, x.relatedRule);
    linkFine(at, x.fineId);
    practice(at, x.practice);
  });
  lists.rules?.forEach((x) => {
    const at = `ref/rules.json › ${String(x.id)}`;
    fields(x, SPECS.rule, at);
    oneOf(x.topic, ENUMS.ruleTopic, at, "topic");
    linkAll(at, x.signs, signIds, "ref/signs.json", "signs");
    linkAll(at, x.terms, termIds, "ref/terms.json", "terms");
    linkFine(at, x.fineId);
    practice(at, x.practice);
  });
  lists.fines?.forEach((x) => {
    const at = `ref/fines.json › ${String(x.id)}`;
    fields(x, SPECS.fineItem, at);
    if (x.mrp === undefined && x.penalty === undefined) error(at, 'needs "mrp" (amount in МРП) or "penalty" (other punishment)');
    linkRule(at, x.relatedRule);
  });
  lists.terms?.forEach((x) => {
    const at = `ref/terms.json › ${String(x.id)}`;
    fields(x, SPECS.term, at);
    linkAll(at, x.signs, signIds, "ref/signs.json", "signs");
    linkAll(at, x.rules, ruleIds, "ref/rules.json", "rules");
  });
  lists.dtp?.forEach((x) => {
    const at = `ref/dtp.json › ${String(x.id)}`;
    fields(x, SPECS.dtp, at);
    (Array.isArray(x.steps) ? x.steps : []).forEach((s, i) => fields(s, SPECS.dtpStep, `${at} › step ${i + 1}`));
    linkFine(at, x.fineId);
  });

  // ---------- Almaty ----------
  if (bundle.almaty) checkAlmaty(bundle.almaty);

  // ---------- Texts everywhere ----------
  scanTexts(bundle.course, "course.json");
  scanTexts(bundle.scenarios, "scenarios.json");
  for (const key of Object.keys(ID_PREFIX) as (keyof Reference)[]) scanTexts(ref[key], `ref/${key}.json`);
  if (bundle.almaty) for (const [key, list] of Object.entries(bundle.almaty)) scanTexts(list, `almaty/${key}.json`);

  return issues;

  function checkAlmaty(data: Record<keyof AlmatyContent, unknown>) {
    /** A list file: must be an array of objects with unique ids. */
    const listOf = (key: keyof AlmatyContent): Obj[] => {
      const file = `almaty/${key}.json`;
      const list = data[key];
      if (!Array.isArray(list)) {
        error(file, "expected an array");
        return [];
      }
      const seen = new Set<string>();
      list.forEach((x, i) => {
        const id = isObj(x) && typeof x.id === "string" ? x.id : `#${i}`;
        if (seen.has(id)) error(`${file} › ${id}`, "duplicate id");
        seen.add(id);
      });
      return list.filter(isObj);
    };
    // Facts rule: no number without a source and a date.
    const source = (v: unknown, at: string) => {
      if (v === undefined) return error(at, "missing source (every statistic needs { name, date })");
      fields(v, SPECS.source as Spec, `${at} › source`);
    };

    const stats = listOf("cityStats");
    const hotspots = listOf("hotspots");
    const scenarios = listOf("scenarios");
    const tasks = listOf("scooterTasks");
    const rulesList = listOf("scooterRules");
    const hotspotIds = new Set(hotspots.map((h) => h.id as string));
    const scenarioIdsA = new Set(scenarios.map((s) => s.id as string));

    stats.forEach((x) => {
      const at = `almaty/cityStats.json › ${String(x.id)}`;
      fields(x, SPECS.cityStat, at);
      source(x.source, at);
    });

    hotspots.forEach((x) => {
      const at = `almaty/hotspots.json › ${String(x.id)}`;
      fields(x, SPECS.hotspot, at);
      if (fields(x.stats, SPECS.hotspotStats, `${at} › stats`)) source(x.stats.source, `${at} › stats`);
      if (x.demo === true) warn(at, "ДЕМО-данные — replace with sourced police data (shown with the «ДЕМО-данные» label)");
      if (typeof x.lat === "number" && typeof x.lng === "number") {
        const inBox = x.lat >= ALMATY_BOX.lat[0] && x.lat <= ALMATY_BOX.lat[1] && x.lng >= ALMATY_BOX.lng[0] && x.lng <= ALMATY_BOX.lng[1];
        if (!inBox) error(at, `coordinates ${x.lat}, ${x.lng} are outside Almaty`);
      }
      (Array.isArray(x.causes) ? x.causes : []).forEach((c, i) => {
        if (!fields(c, SPECS.cause, `${at} › cause ${i + 1}`)) return;
        oneOf(c.tag, ENUMS.causeTag, at, `cause ${i + 1} tag`);
        if (c.share !== undefined && (typeof c.share !== "number" || c.share < 0 || c.share > 100)) error(at, `cause ${i + 1}: share must be 0–100`);
      });
      linkAll(at, x.scenarioIds, scenarioIdsA, "almaty/scenarios.json", "scenarioIds");
      if (Array.isArray(x.scenarioIds) && x.scenarioIds.length === 0) warn(at, "no scenarios for «Тренировать эту зону»");
    });

    const sets: Record<string, Record<string, number>> = { A: {}, B: {} };
    scenarios.forEach((x) => {
      const at = `almaty/scenarios.json › ${String(x.id)}`;
      fields(x, SPECS.almatyScenario, at);
      oneOf(x.category, ENUMS.almatyCategory, at, "category");
      oneOf(x.set, ENUMS.set, at, "set");
      linkRule(at, x.ruleId, "ruleId");
      linkFine(at, x.fineId);
      if (typeof x.hotspotId === "string" && !hotspotIds.has(x.hotspotId)) error(at, `hotspotId "${x.hotspotId}" not found in almaty/hotspots.json`);
      if (typeof x.timerSec === "number" && (x.timerSec < 7 || x.timerSec > 10)) error(at, `timerSec ${x.timerSec} must be 7–10`);

      const actions = Array.isArray(x.actions) ? (x.actions as string[]) : [];
      actions.forEach((a) => oneOf(a, ENUMS.action, at, "action"));
      if (new Set(actions).size !== actions.length) error(at, "actions must not repeat");
      if (actions.length < 2 || actions.length > 4) warn(at, `show 2–4 actions (has ${actions.length})`);
      if (typeof x.correct === "string" && !actions.includes(x.correct)) error(at, `correct "${x.correct}" is not one of the actions`);
      for (const [key, label] of [["outcomes", "outcome"], ["actionHints", "hint"]] as const) {
        if (!isObj(x[key])) continue;
        for (const [a, v] of Object.entries(x[key] as Obj)) {
          if (!actions.includes(a)) error(at, `${label} for "${a}", which is not one of the actions`);
          if (key === "outcomes" && fields(v, SPECS.outcome, `${at} › outcome ${a}`)) oneOf(v.animation, ENUMS.animation, at, `outcome ${a} animation`);
          if (key === "actionHints" && !isL10n(v)) error(at, `hint for "${a}" should be { ru, kz }`);
        }
      }
      if (isObj(x.outcomes)) for (const a of actions) if (!(a in x.outcomes)) warn(at, `no outcome for action "${a}"`);

      if (checkScene(x.scene, at)) {
        const scene = x.scene as unknown as Scene;
        const player = scene.cars.find((c) => c.isPlayer);
        if (!player) error(at, "the scene needs a player (isPlayer: true)");
        if (actions.includes("changeLane")) {
          const n = player ? lanesFrom(x.scene as Obj, player.from) : 0;
          if (x.changeLaneTo === undefined) error(at, 'changeLaneTo is required when "changeLane" is an action');
          else if (!Number.isInteger(x.changeLaneTo) || (x.changeLaneTo as number) < 1 || (x.changeLaneTo as number) > n)
            error(at, `changeLaneTo ${String(x.changeLaneTo)} is not a lane of the player's direction (1–${n})`);
        }
      }
      if (x.set === "A" || x.set === "B") {
        const counts = sets[x.set];
        counts[x.category as string] = (counts[x.category as string] ?? 0) + 1;
      }
    });
    // Pre / post forms: same size, same category balance.
    const total = (s: Record<string, number>) => Object.values(s).reduce((a, b) => a + b, 0);
    for (const set of ["A", "B"]) if (total(sets[set]) !== SET_SIZE) warn("almaty/scenarios.json", `set ${set} should have ${SET_SIZE} scenarios (has ${total(sets[set])})`);
    const balance = (s: Record<string, number>) => ENUMS.almatyCategory.map((c) => `${c} ${s[c] ?? 0}`).join(", ");
    if (balance(sets.A) !== balance(sets.B)) warn("almaty/scenarios.json", `sets A and B should have the same category balance (A: ${balance(sets.A)}; B: ${balance(sets.B)})`);

    tasks.forEach((x) => {
      const at = `almaty/scooterTasks.json › ${String(x.id)}`;
      fields(x, SPECS.scooterTask, at);
      source(x.source, at);
      const zones = Array.isArray(x.zones) ? x.zones : [];
      const seen = new Set<string>();
      zones.forEach((z, i) => {
        if (!fields(z, SPECS.zone, `${at} › zone ${i + 1}`)) return;
        oneOf(z.id, ENUMS.zone, at, `zone ${i + 1} id`);
        if (seen.has(z.id as string)) error(at, `zone "${String(z.id)}" appears twice`);
        seen.add(z.id as string);
      });
      if (zones.length === 0) error(at, "no zones");
      else if (!zones.some((z) => isObj(z) && z.allowed === true)) error(at, "at least one zone must be allowed");
    });

    rulesList.forEach((x) => {
      const at = `almaty/scooterRules.json › ${String(x.id)}`;
      fields(x, SPECS.scooterRule, at);
      oneOf(x.tone, ENUMS.ruleTone, at, "tone");
      source(x.source, at);
      (Array.isArray(x.chips) ? x.chips : []).forEach((c, i) => fields(c, SPECS.chip, `${at} › chip ${i + 1}`));
    });

    // SUS: exactly the 10 standard items, in order (the score formula depends on the position).
    const susItems = listOf("sus");
    susItems.forEach((x) => fields(x, SPECS.susItem, `almaty/sus.json › ${String(x.id)}`));
    if (susItems.length !== SUS_ITEMS) error("almaty/sus.json", `the survey needs exactly ${SUS_ITEMS} items (has ${susItems.length})`);
  }
}
