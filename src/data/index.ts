// Typed access to the content files. Replace the JSON with real content — no code changes needed.
// The shapes are checked by `npm run validate` (src/logic/validateContent.ts), not by these casts.
import type { AlmatyContent, Course, Reference, Scenario } from "../types.ts";
import cityStats from "./almaty/cityStats.json";
import hotspots from "./almaty/hotspots.json";
import almatyScenarios from "./almaty/scenarios.json";
import scooterTasks from "./almaty/scooterTasks.json";
import scooterRules from "./almaty/scooterRules.json";
import sus from "./almaty/sus.json";
import courseRaw from "./course.json";
import scenariosRaw from "./scenarios.json";
import signs from "./ref/signs.json";
import markings from "./ref/markings.json";
import signals from "./ref/signals.json";
import rules from "./ref/rules.json";
import fines from "./ref/fines.json";
import terms from "./ref/terms.json";
import dtp from "./ref/dtp.json";

export const course = courseRaw as Course;
export const scenarios = scenariosRaw as Scenario[];
export const reference = { signs, markings, signals, rules, fines, terms, dtp } as Reference;

export const scenarioById = (id: string) => scenarios.find((s) => s.id === id);
export const fineById = (id: string | undefined) => (id ? reference.fines.find((f) => f.id === id) : undefined);

/** Almaty section content (src/data/almaty/*.json). */
export const almaty = { cityStats, hotspots, scenarios: almatyScenarios, scooterTasks, scooterRules, sus } as AlmatyContent;
export const almatyScenarioById = (id: string) => almaty.scenarios.find((s) => s.id === id);
export const hotspotById = (id: string | undefined) => (id ? almaty.hotspots.find((h) => h.id === id) : undefined);
