// Content checks for `npm run validate` (scripts/validate-content.ts). Pure: takes the parsed JSON,
// returns issues. Errors break the app (missing fields, dead links); warnings are template guidance.
import type { Reference, Scenario, Scene, Step } from "../types.ts";

export type Issue = { level: "error" | "warning"; where: string; message: string };

export type ContentBundle = {
  course: unknown;
  scenarios: unknown;
  ref: Record<keyof Reference, unknown>;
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
  scene: { layout: "string", roads: "array", signs: "array", light: "array?", cars: "array", lanes: "array?", crosswalks: "array?" },
  car: { id: "string", from: "string", turn: "string", lane: "number?", label: "string", isPlayer: "boolean?" },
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
};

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
    return true;
  };

  const checkStep = (step: unknown, where: string, inRound = false) => {
    if (!isObj(step)) return error(where, "step should be an object");
    const id = typeof step.id === "string" ? step.id : "?";
    const at = `${where} › ${id}`;
    if (stepIds.has(id)) error(at, "duplicate step id");
    stepIds.add(id);
    const type = step.type as Step["type"];
    if (!(type in SPECS) || ["module", "lesson", "card", "pair"].includes(type)) return error(at, `unknown step type "${String(type)}"`);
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

  // ---------- Texts everywhere ----------
  scanTexts(bundle.course, "course.json");
  scanTexts(bundle.scenarios, "scenarios.json");
  for (const key of Object.keys(ID_PREFIX) as (keyof Reference)[]) scanTexts(ref[key], `ref/${key}.json`);

  return issues;
}
