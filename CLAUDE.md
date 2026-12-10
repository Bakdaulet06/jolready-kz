# CLAUDE.md — JolReady KZ (v2 — redesign)

## What this project is
JolReady KZ is a web app for learning Kazakhstan's road rules (ПДД РК) for the driving theory exam.
Learners go through **modules → lessons → steps** (theory, then mixed practice tasks, then a final road scenario),
look things up in a **reference book** (signs, rules, fines…), and practise road **situations**.

University final-project **demo**, not production. Deadline: **2 days**. One developer + Claude Code.
Content is still being written → everything runs on **sample data** that can be replaced without code changes.

> This file REPLACES the previous CLAUDE.md. The app is being rebuilt on a new design and a new structure.
> Old pages/components that don't match this file must be removed (see "Migration").

---

## Design (source of truth)
- The approved design is **`design/jolready-design-v3.html`**. Every screen must match it: layout, spacing, colors, typography, components.
- Open it in a browser to see the screens. Each screen is a `<template id="tpl-ROUTE">`; its behaviour is in `<script type="text/plain" id="js-ROUTE">`.
- **Design tokens:** copy the `tailwind.config` from that file (colors, borderRadius, spacing, fontFamily, fontSize, transitions) into `tailwind.config.js` **unchanged**. Use the token class names (`bg-light-surface-container-low`, `text-label-md`, `border-warning`…), never raw hex.
- Fonts: Onest (headings/labels), Noto Sans (body), JetBrains Mono (numbers/codes). Icons: Material Symbols Outlined. Load them in `index.html`.
- Accent = `warning` family (current item, primary button, active nav). `success` / `light-error` only for correct / wrong and fines.
- Do not invent new styles. If a screen isn't in the design, compose it from the same components.
- **Road scenes in the design are static pictures.** They define only the look (colors, layout, panel next to the scene).
  The **behaviour comes from the existing code and must be kept**: tapping cars in order with number badges, Undo/Check,
  lane and stop/go choices, the correct-pass animation, the collision animation on a wrong answer, paths shown only after
  the answer. Restyle these to the design; do not replace them with static images.

---

## App structure and routes
App-wide **left sidebar** (as in the design): Главная, Уроки, Ситуации, Конструктор, Справочник; at the bottom РУС/ҚАЗ switch and "Сбросить прогресс". Mobile: the sidebar becomes a bottom tab bar with the same 5 items.

| Route | Screen (design template) |
|---|---|
| `/` | Главная — `tpl-home` |
| `/lessons` | Module path — `tpl-lessons` (view "path") |
| `/lessons/:moduleId` | Module page — `tpl-lessons` (view "module") |
| `/lessons/:moduleId/:lessonId/:stepId` | Step screen — `tpl-l221` … `tpl-l228` (one layout per step type) |
| `/lessons/:moduleId/:lessonId/done` | Lesson complete — `tpl-lessons` (view "complete") |
| `/lessons/:moduleId/test` | Module test — `tpl-lessons` (view "exam") |
| `/situations` | Situations list — `tpl-situations` |
| `/builder` | Builder — `tpl-builder` (placeholder for now) |
| `/ref` | Reference home — `tpl-ref` |
| `/ref/signs`, `/ref/signs/:id` | `tpl-ref-signs`, `tpl-ref-sign` |
| `/ref/signals/:id` | `tpl-ref-signal` |
| `/ref/rules`, `/ref/rules/:id` | `tpl-ref-rules` (list + detail on one screen) |
| `/ref/fines`, `/ref/fines/:id` | `tpl-ref-fines` (table + detail on one screen) |
| `/ref/terms`, `/ref/terms/:id` | `tpl-ref-terms` |
| `/ref/dtp/:id` | `tpl-ref-dtp` |
| `/ref/search?q=` | `tpl-ref-search` |

Links between screens follow the `WIRING` object at the bottom of the design file (e.g. sign → its rule, rule → its fine, "Потренироваться" → a lesson step).

---

## Tech stack
React 18 + Vite + TypeScript · React Router · Tailwind (tokens from the design) · framer-motion (scene animation) · react-leaflet (mini-map, OSM attribution required) · Vitest.
No backend, no auth. Progress in `localStorage`.

---

## Data model (all content is data — nothing hard-coded in components)
Every user-facing content string is `{ ru: string; kz: string }` (type `L10n`). Missing Kazakh → put `"[KZ] " + Russian`.

### Course — `src/data/course.json`
```ts
type Module = { id: string; number: number; title: L10n; lessons: Lesson[]; test: Step[] };
type Lesson = { id: string; number: string /* "2.2" */; title: L10n; steps: Step[] };
type Step =
  | { id: string; type: 'theory'; title: L10n; cards: { title: L10n; text: L10n; rule: string; takeaway?: L10n; scene?: Scene }[] }
  | { id: string; type: 'truefalse'; statement: L10n; answer: boolean; explanation: L10n; rule: string }
  | { id: string; type: 'signMatch'; pairs: { signId: string; meaning: L10n }[] }
  | { id: string; type: 'mcq'; question: L10n; options: L10n[]; correct: number; explanation: L10n; rule: string; fineId?: string }
  | { id: string; type: 'spotViolator'; scene: Scene; violator: string; explanation: L10n; rule: string; fineId?: string }
  | { id: string; type: 'fine'; violation: L10n; optionsMrp: number[]; correctMrp: number; article: string; explanation: L10n }
  | { id: string; type: 'scenario'; scenarioId: string }
  | { id: string; type: 'finalRound'; questions: (Step & { type: 'mcq' | 'truefalse' })[] };
```
Step ids are `"2.2.5"` style. The first step of every lesson is `theory`.

### Situations — `src/data/scenarios.json`
Keep the existing `Scenario` / `Scene` types (order / lane / stopgo, `real` for Almaty places).

### Reference — `src/data/ref/*.json`
`signs.json`, `markings.json`, `signals.json`, `rules.json`, `fines.json`, `terms.json`, `dtp.json`.
Fields follow `content/REFERENCE_TEMPLATES.md` exactly (ids like `sign-2.4`, `rule-58`, `fine-594-2`, `term-…`).
Links are by id (`relatedRule: "rule-58"`, `fineId: "fine-594-2"`, `practice: "2.2.3"`).

### Money
`1 МРП = 4325 ₸` (2026) in **one** constant `MRP_KZT` in `src/logic/money.ts`. Always show "N МРП · X ₸" computed from it.

---

## Progress logic (`src/logic/` — pure functions + Vitest tests)
- Storage key `jolready:v2`: `{ lang, steps: { [stepId]: { done: boolean; correct: boolean | null; ts } }, attempts: Attempt[] }`.
- **Step done** when the user answered it (correct or not) or finished the theory cards. Done = ✓ in all checklists.
- **Unlocking:** in a lesson, all task steps are locked until the theory step is done. The module test unlocks when all lessons of the module are done. Mock exam (end of path) unlocks at readiness ≥ 75%.
- **Current step** = first not-done step of the first not-finished lesson. "Продолжить" everywhere opens it.
- **Readiness** (keep existing tie-break rules): per module, last 10 answered attempts; scenario/spotViolator weigh 2, others 1. Overall = average of modules. Colors: ≥ 75 success, 50–74 warning, < 50 error.
- **Lesson complete screen:** X of N correct, readiness before → after, "Повторить ошибки (n)" reopens the wrong steps.
- **Module test:** 10 steps, pass = 7/10.
- `seedDemoProgress()` (dev or `?demo=1`): module 1 done, lesson 2.1 done, lesson 2.2 steps 1–4 done → current step 2.2.5. Readiness ≈ 43% (module 1 = 100, module 2 = 73), rising to ≈ 46% after lesson 2.2.
- "Сбросить прогресс" clears progress, keeps language.

---

## Migration (what to do with the old code)
**Keep and adapt:**
- `logic/storage.ts`, `logic/readiness.ts` (+ tests), `logic/checkAnswer.ts`
- `i18n/` (useT, pick, ru.json, kz.json)
- `components/scene/*` SceneRenderer — **restyle** to the design's scenes (flat, slate roads, white cars with letter, black outline; player car yellow)
- `MiniMap`, scenario answer logic (`order` / `lane` / `stopgo`), `seedDemoProgress`
- **`ScenarioPlayer` and all scene animations (framer-motion): correct pass, collision, paths after answer — keep the
  behaviour 100%, change only the styling.** Reuse the same player inside lesson steps (`scenario` step and the
  final step of each lesson) and on the Situations page. `spotViolator` uses the same scene + car tapping, and after
  the answer animates the violator's path.
- Before touching scenario code, run the current scenarios and note how they behave; after restyling, check that
  every scenario still behaves the same.

**Replace:** layout/header, all pages, cards, buttons, progress bars, feedback panels → rebuild from the design.
**Delete:** old pages/components not used by the routes above, old `design/` files except `jolready-design-v3.html`.

Work on a branch: `git checkout -b redesign`.

---

## Folder structure
```
src/
  main.tsx, App.tsx            # router + AppShell
  components/
    layout/   AppShell, Sidebar, BottomTabs
    ui/       Button, Card, Tag, ProgressBar, StepStatusDot, Feedback, FineBlock, Collapsible, SearchInput
    scene/    SceneRenderer, Car, Sign, TrafficLight
    lesson/   StepLayout (header + outline pane + stage), StepOutline,
              steps/ TheoryStep, TrueFalseStep, SignMatchStep, McqStep, SpotViolatorStep, FineStep, ScenarioStep, FinalRoundStep
    ref/      SignTile, RefRow, RefLinkChip
  pages/      Home, LessonsPath, ModulePage, StepPage, LessonDone, ModuleTest, Situations, Builder,
              RefHome, RefSigns, RefSign, RefSignal, RefRules, RefFines, RefTerms, RefDtp, RefSearch
  data/       course.json, scenarios.json, ref/*.json
  logic/      storage, progress (done/locked/current), readiness, checkAnswer, money, search
  i18n/
  types.ts
```
`StepPage` reads the step from data and renders the matching `steps/*` component inside `StepLayout`. **One component per step type** — adding a lesson never needs code changes.

---

## Sample data rules
- Sample items carry `"sample": true`; rule fields are prefixed `SAMPLE` (e.g. `"SAMPLE п. 13.12"`). In dev mode show a small SAMPLE badge.
- Sample rule numbers/fines are placeholders — never present them as verified law. Real content (Приказ МВД РК № 534, КоАП РК) replaces them later.
- Minimum sample content: 4 modules; module 2 with lessons 2.1–2.3 (2.2 has all 8 step types exactly as in the design); 1 lesson in modules 1, 3, 4; reference: 10 signs, 3 signals, 5 rules, 8 fines, 6 terms, 2 dtp guides.

---

## Real content (coming later) — the data must fit the templates
All current content is **test data**. The real content is being written by the content team using two template files:
- `content/TEMPLATES.md` — lessons and tasks (Теория, Выбор ответа, Верно/Неверно, Знак → значение, Найди нарушителя, Сколько штраф, Ситуация, Финальный раунд, Контрольная)
- `content/REFERENCE_TEMPLATES.md` — reference items (Знак, Разметка, Сигнал, Правило, Штраф, Термин, Порядок действий при ДТП)

Rules so the real content drops in later with **no code changes**:
1. **Every field in those templates must exist in the data types** (`types.ts`, `course.json`, `ref/*.json`), with the same meaning. Read both template files before writing the types. If a template field has no place in the types, add it; don't drop it.
2. **Test data must use the same shape** as real data will — same fields, same ids style (`2.2.5`, `sign-2.4`, `rule-58`, `fine-594-2`), RU + KZ for every text.
3. **UI never hard-codes content.** Texts, rule numbers, fines, sign lists, lesson lists, step order — all come from data. Screens must work with any number of modules, lessons, steps, signs, fines etc. (not just the sample counts).
4. **Template → data mapping for scenes:** the "Въезды" (Север/Юг/Запад/Восток: нет / главная / уступите / стоп / светофор) and "Машины" (A — с юга, налево; ВЫ) blocks of the templates map directly to the `Scene` type. Keep `Scene` able to express everything those blocks allow.
5. **Add `scripts/validate-content.ts`** (`npm run validate`): checks every data file — required fields present, `ru` and `kz` present, all linked ids exist (`fineId`, `relatedRule`, `signId`, `practice`, `scenarioId`), every lesson starts with `theory`, every `mcq` has a valid `correct` index. Prints clear errors with the item id. Run it after every content import.
6. **Import process** (later): the team sends a filled template file (e.g. `урок-2.2.md`) → Claude Code converts it to JSON in `src/data/` following these types → `npm run validate` → remove `"sample": true` from replaced items.

---

## Build order (check off as done)
**Day 1**
- [x] Branch `redesign`; Tailwind tokens + fonts + icons from the design
- [x] AppShell + Sidebar + routes (empty pages), BottomTabs on mobile
- [x] Read `content/TEMPLATES.md` + `content/REFERENCE_TEMPLATES.md`; types covering every template field
- [x] Sample `course.json` + `ref/*.json` in the template shape; `npm run validate`; `progress.ts` (done / locked / current) with tests
- [x] Lessons: LessonsPath, ModulePage, StepLayout + StepOutline
- [x] Step components: theory, truefalse, mcq, signMatch, spotViolator, fine, scenario, finalRound
      (scenario + spotViolator reuse the existing animated ScenarioPlayer / SceneRenderer)
- [x] LessonDone, ModuleTest

**Day 2**
- [x] Home (readiness, Continue card, module progress, quick links)
- [x] Reference: RefHome, signs list + sign card, rules, fines, terms, signals, dtp, search — all cross-links
- [x] Situations list (+ open scenario), Builder placeholder
- [x] Kazakh pass on all screens, mobile pass
- [x] Demo script end to end, `npm run build` + `npm run test` pass, no console errors. **Feature freeze.**

## Demo script
1. Главная → readiness 43%, "Продолжить" → step 2.2.5.
2. Solve "Найди нарушителя" wrong → feedback with rule + fine → Далее.
3. 2.2.6 fine → 2.2.7 scenario → 2.2.8 final round → "Урок 2.2 пройден", readiness goes up.
4. Module page: checklist all ✓ for 2.2, lesson 2.3 tasks locked until its theory.
5. Справочник → sign 2.4 → its rule → its fine → "Потренироваться" opens the lesson step.
6. Switch to ҚАЗ — everything still works.

## Rules for Claude Code
- Match the design file; don't add features or styles that aren't there.
- Show a plan before big changes; work one checklist item at a time and stop for review.
- Keep logic in `src/logic/` as pure, tested functions. TypeScript strict.
- No new dependencies beyond the stack without asking.
- Tick items in "Build order" as they are finished.

## Notes
- **Commands:** `npm run dev` · `build` (tsc -b + vite) · `test` (vitest) · `lint` · `validate`.
- **Environment:** Windows + PowerShell. Tailwind is **v4** (`@tailwindcss/vite`): load `tailwind.config.js` with `@config` in `src/index.css` (no PostCSS config). React Router 7, framer-motion 15. Smoke-test with `npx.cmd vite --port 5179 --strictPort`. Edge is installed for headless screenshots.
- **Scene conventions:** `cross` = NS × EW road; `T` = EW through road + a stem to the S; `straight` = one road, no junction. `roads[].lanes` = total lanes in both directions. `at` on signs, lights and crosswalks = the approach from that side. `cars[].lane`: 1 = leftmost lane in the car's own direction. `lanes[]` for `lane` scenarios are listed left to right (`l1` = leftmost). Scene SVG is 400×400, drawn from data by `SceneRenderer`.
  `cars[].kind`: car (default) / bus / scooter — registered once in `components/scene/elements/registry.ts` (+ size in `VEHICLE_SIZE`); the constructor reuses the same bodies.
  `strips[]`: `brtLane` / `bikeLane` mark an existing lane of traffic from `at` (default the rightmost); `bikePath` / `sidewalk` lie beside the road on that driver's right.
  `courtyards[]`: driveway on the right of traffic from `at`, `along` px from the junction edge (negative = past the centre on a straight road); a car with `courtyard` starts there.
  A scooter with `place` rides on that strip instead of a lane.
- **Retries:** only the first attempt per player session counts toward readiness; later attempts are stored with `retry: true`. A retry still marks the step done.
- **Mini-map:** react-leaflet, lazy-loaded, zoom 17, static (no drag or zoom). The pin is a CircleMarker, so Leaflet's broken default icon is never used. The OSM attribution must always show. Import `leaflet/dist/leaflet.css`.
- **i18n:** `t("key")` for UI strings, `pick(l10n)` for content. A missing key renders the key itself. `<html lang>` is `kk` for Kazakh.
- **Storage:** every read and write is in try/catch; bad data falls back to an empty state.
- **Reduced motion:** with `prefers-reduced-motion`, the scene result shows at once (no driving, flash or shake).
- **Almaty trainer:** training never uses set B (the post-test stays unseen). Answers are also stored as readiness
  attempts with `moduleId: "almaty:<category>"` (weight 2); course readiness ignores them. Sessions live in
  `almaty.sessions` (last 50); the summary page closes the session it shows. Outcome animations come from
  `planOutcome` (`scene/motion.ts`): the scenario's `outcomes[action].animation` decides safe / collision / nearMiss,
  the planner finds where the player meets someone. No animation given → a wrong action only flashes red.
  The trainer start screen takes `?zone=<hotspotId>` (place card) and `?category=<category>` (home weak areas).
- **Hotspot map:** react-leaflet like the mini-map (lazy, OSM attribution), CircleMarkers sized by area
  (`markerRadius`), the number on each marker. Every number on the map/place screens shows its `Source`; causes
  without `share` are listed, never given percentages. The place card's still scene is a training situation (never set B).
- **Scooters:** rule cards and zone tasks are data (`scooterRules.json` with optional `tone`, `scooterTasks.json`).
  A task is right only when exactly the allowed zones are picked; each answer is a readiness attempt for
  `almaty:scooters2026` (weight 1). The scooter situations themselves are the trainer's `scooters2026` category.
- **Almaty on phones:** the timed situation must fit above the tab bar without scrolling (scene capped at 34svh,
  2×2 actions without hints, clock-only timer line); the result's «К итогу / Дальше» row is sticky above the tabs.
- **Evaluation:** tests show no result screen between situations (they measure, the trainer teaches). Pre = set A,
  post = set B, both shuffled, timer forced on; stored in `almaty.assessments.pre|post` (one each). The post-test
  unlocks after a finished training session started after the pre-test. SUS items are data (`almaty/sus.json`,
  standard 10, validated). A new participant on the same device: export, then «Сбросить прогресс».

---

## Constructor (Конструктор ситуаций) — MAIN FEATURE

The constructor is the app's main differentiator. Users build an intersection situation, press «Решить», and get
the passing order with a reason + ПДД citation for every participant, plus an animated replay.

**Design:** `design/jolready-design-v3.html`, routes `builder`, `builder-states`, `builder-solve`, `builder-live`,
`builder-cases`, `builder-quiz`, `builder-share`, `builder-mobile` (tab strip at the top of each builder screen).
The design's scripts are **mockups**: the solving logic in them is fake (hard-coded order). Use them for look and
interaction only. The real logic is described below.

### App routes
`/builder` (edit) · `/builder/solve` (result + player) · `/builder/quiz` («Проверь себя») · `/builder?s=<encoded>` (shared scene)

### Architecture — 6 independent layers (each only knows the layer below)
```
src/constructor/
  model/      scene.ts (types, defaults, version), validate.ts, encode.ts (URL share), presets.ts
  solver/     index.ts (solve), conflicts.ts (which pairs conflict), graph.ts (yield graph → steps, cycles)
              rules/ emergency.ts · trafficLight.ts · prioritySigns.ts · equalRightHand.ts · leftTurnYield.ts · pedestrians.ts
              rules/index.ts (ordered registry)
  render/     ConstructorCanvas.tsx (SVG layers: roads → markings → signs → lights → paths → participants → UI)
              registry.ts (element registry: kind → { Render, Panel, defaults, paths })
              elements/ Car.tsx · Emergency.tsx · Pedestrian.tsx · Sign.tsx · TrafficLight.tsx · Crosswalk.tsx
  editor/     useEditor.ts (state + history undo/redo), tools (select, add, delete), PropertiesPanel.tsx, Palette.tsx
  player/     usePlayer.ts (timeline from solver steps: play / pause / step / replay), reuse existing framer-motion car animation
  modes/      FreeMode.tsx · QuizMode.tsx
  __tests__/  fixtures/*.json + solver.test.ts + one test file per rule
```

### Layer 1 — Scene model (pure data, versioned)
```ts
type Approach = 'N' | 'S' | 'W' | 'E';
type Maneuver = 'straight' | 'left' | 'right' | 'uturn';
type Control =
  | { kind: 'none' }
  | { kind: 'sign'; sign: 'main' | 'yield' | 'stop'; mainDirection?: Approach[] }   // plate «направление главной дороги»
  | { kind: 'light'; state: 'red' | 'yellow' | 'green'; arrow?: 'left' | 'right' };
type Participant =
  | { id: string; kind: 'car'; from: Approach; lane: number; maneuver: Maneuver; isMe?: boolean; label: string }
  | { id: string; kind: 'emergency'; from: Approach; lane: number; maneuver: Maneuver; siren: boolean; label: string }
  | { id: string; kind: 'pedestrian'; crosswalk: Approach; direction: 'cw' | 'ccw' };
  // later: tram, bus, scooter — add a union member + registry entry + rule, nothing else changes
type ConstructorScene = {
  version: 1;
  layout: { type: 'cross' | 'T'; rotation: 0 | 90 | 180 | 270; lanes: Partial<Record<Approach, number>> };
  approaches: Partial<Record<Approach, { control: Control; crosswalk?: boolean }>>;
  participants: Participant[];
};
```
Must stay compatible with the lessons' `Scene` (write an adapter `toLessonScene` / `fromLessonScene`) so constructor
situations can become lesson tasks later and lesson scenarios can open in the constructor.

### Layer 2 — Solver (rules engine, the core)
```ts
interface Rule {
  id: string;                       // 'equal-right-hand'
  priority: number;                 // lower = checked first
  applies(scene, a, b): boolean;    // does this rule decide between a and b?
  decide(scene, a, b): { yields: string /* id */; to: string; reason: L10n };
  citation: { rule: string; refId?: string; signRefId?: string };   // 'п. __ ПДД РК' + reference links
}
type SolveResult =
  | { ok: true; steps: { participants: string[]; reasons: Record<string, Reason[]> }[] }   // same step = move together
  | { ok: false; kind: 'deadlock'; cycle: string[]; message: L10n; hint: L10n }
  | { ok: false; kind: 'invalid'; problems: { message: L10n; highlight: string[] }[] }
  | { ok: false; kind: 'unsupported'; message: L10n; hint: L10n };
```
Algorithm: find conflicting pairs (paths cross or merge) → for each pair ask rules in priority order, first rule that
applies decides → build yield graph → topological sort into steps (non-conflicting participants share a step) →
a cycle = deadlock. Every reason carries its rule citation.

Rules (priority order):
1. **emergency** — vehicle with siren goes first
2. **trafficLight** — light state + additional arrow; with lights, signs are ignored
3. **prioritySigns** — main / yield / stop, including a **bending main road** (`mainDirection`)
4. **equalRightHand** — equal intersection: yield to the vehicle on the right
5. **leftTurnYield** — turning left / U-turn yields to oncoming straight / right
6. **pedestrians** — a turning vehicle yields to pedestrians on the crosswalk it turns onto

**Rule texts and point numbers are placeholders until the content team verifies them against Приказ МВД РК № 534.**
Keep every citation in one file `solver/citations.ts` so they can be fixed in one place.

### Validation (before solving) — calm messages, never red errors
- two participants on the same approach + lane
- «Главная» on all approaches; lights on only some approaches
- fewer than 2 vehicles
- anything the rules don't cover → `unsupported` (never guess)

### Layer 3–4 — Render + Editor
- Element **registry**: each kind registers `Render`, `Panel` (properties built from standard fields: segmented, toggle, select), `defaults`, `paths(maneuver)`.
- Editing: tap «+» on an approach or drag from the palette; select → properties panel; select an approach → regulation panel.
- **Undo/Redo** via history stack; **Очистить**; presets from `presets.ts`.
- **Live re-solve**: in result view, any change re-runs the solver; show «Порядок изменился» and highlight changed rows.

### Layer 5 — Player
Timeline from `steps`: cars in a step move together along their paths. Play / Pause / Next step / Replay,
progress bar per step, the active step's explanation row highlighted. **Reuse the existing framer-motion car animation.**

### Layer 6 — Modes
- **Свободный**: build → solve → player.
- **Проверь себя**: canvas locked, user taps cars in order (same-step cars may be tapped in any order among themselves),
  «Проверить» → two-column comparison + explanation, «Ещё раз», «Показать анимацию».
- **Share**: `encode.ts` → compact base64url of the scene in `?s=`; opening the link loads the scene. Copy button.

### Presets (`presets.ts`)
Равнозначный перекрёсток · Главная поворачивает · Поворот налево на зелёный · Спецмашина · Пешеход на переходе ·
пр. Абая × пр. Достык (Алматы, `real: true`).

### Tests (required — a rules app must be right)
- `fixtures/*.json`: `{ name, scene, expected: string[][] /* steps */ }` — at least one per rule + combinations + deadlock + invalid.
- Content team can add fixtures as JSON without code. `npm run test` must pass.

### Build order (constructor)
- [x] Model types + validate + presets + encode/decode (with tests)
- [x] Solver: conflicts + graph + rules 1–6 + fixtures (tests green before any UI)
- [x] Canvas rendering from the model (restyle existing SceneRenderer to the design)
- [x] Editor: palette, «+» on approaches, selection, properties panel, regulation panel, undo/redo, clear, presets
- [x] Result view: steps panel with reasons + citations (links to reference), validation/deadlock/unsupported messages
- [x] Player with animation; live re-solve
- [x] «Проверь себя» mode
- [x] Share link
- [x] Mobile layout (tabs Добавить / Свойства / Порядок, fixed «Решить»)

---

## Almaty section («Алматы») — local road safety + measurable results

A separate sidebar section (icon `location_city`, between Конструктор and Справочник). Purpose: train fast decisions
in typical Almaty situations, teach the 2026 scooter rules, and **measure learning** with a pre-test → training →
post-test flow whose results can be exported for the final report.

**Design:** `design/jolready-design-v3.html`, routes `almaty*` (tab strip «Экраны «Алматы»» at the top of each screen).
The design's numbers and scripts are mockups. Hotspot numbers on the map/place screens are marked
«ДЕМО-данные» — real data must replace them (see "Facts").

### App routes
| Route | Screen (design template) |
|---|---|
| `/almaty` | Section home — `tpl-almaty` |
| `/almaty/map`, `/almaty/map/:placeId` | Hotspot map + place card — `tpl-almaty-map`, `tpl-almaty-place` |
| `/almaty/train` | Trainer start (set, count, timer on/off) — `tpl-almaty-trainer` |
| `/almaty/train/run` | Timed situation → result → … — `tpl-almaty-situation`, `tpl-almaty-result` |
| `/almaty/train/summary` | Session summary — `tpl-almaty-summary` |
| `/almaty/scooters`, `/almaty/scooters/task` | Scooter rules + "Где можно ехать?" — `tpl-almaty-scooters`, `tpl-almaty-scooters-task` |
| `/almaty/assess` | Evaluation start (profile questions) — `tpl-almaty-assess` |
| `/almaty/assess/pre`, `/almaty/assess/post` | Pre / post test (same runner, timer forced on) |
| `/almaty/assess/results` | Before / after + export — `tpl-almaty-beforeafter` |
| `/almaty/assess/survey` | Usability survey (SUS) — `tpl-almaty-survey` |
| `/almaty/report` | **Team-only** aggregate report (hidden; open with `?team=1`) |

### Reuse — do NOT duplicate
- **Scenes**: the same scene model + renderer + framer-motion animation as lessons and the constructor.
  New participants/elements needed here are added to the **element registry** once and work everywhere:
  `scooter`, `bus` (on a BRT lane), `bikeLane` / `bikePath` / `sidewalk` strips, `courtyardExit`.
- **Fines, rules, reference links**: same data as Справочник (`fineId`, `ruleId` → reference cards). Money via `MRP_KZT`.
- **Weak categories**: extend the readiness/progress engine with Almaty categories; don't write a second one.
- **Map**: same `react-leaflet` component as the mini-map, OSM attribution required.

### Data — `src/data/almaty/*.json` (content = data, RU + KZ for every text)
```ts
type AlmatyCategory = 'maneuvers' | 'brtOneWay' | 'scooters2026' | 'intersections';

type Source = { name: L10n; date: string; url?: string };            // REQUIRED on every statistic

type Hotspot = {
  id: string; name: L10n; lat: number; lng: number; district?: L10n;
  stats: { accidents: number; deaths: number; injured: number; period: L10n; source: Source };
  causes: { label: L10n; share?: number }[];                       // share only if the source gives it
  typicalSituation: L10n; scenarioIds: string[];                   // "Тренировать эту зону"
  demo?: boolean;                                                  // true until replaced with sourced data
};

type CityStat = { id: string; value: string; label: L10n; source: Source };   // home screen cards

type Action = 'brake' | 'yield' | 'changeLane' | 'proceed' | 'stop' | 'wait';
type AlmatyScenario = {
  id: string; category: AlmatyCategory; hotspotId?: string; place?: L10n;
  scene: Scene;                                   // shared scene model
  prompt: L10n; timerSec: number;                 // 7–10
  actions: Action[];                              // buttons shown (usually 4)
  correct: Action;
  outcomes: Partial<Record<Action, { animation?: 'collision' | 'nearMiss' | 'safe'; text: L10n }>>;
  explanation: L10n; ruleId: string; fineId?: string; consequence: L10n;
  set?: 'A' | 'B';                                // assessment forms; omit for training-only
  sample?: boolean;
};

type ScooterZoneTask = { id: string; zones: { id: 'sidewalk'|'bikePath'|'bikeLane'|'roadRightEdge'; allowed: boolean; note: L10n }[]; explanation: L10n; source: Source };
```

### Facts rule (non-negotiable)
- Every statistic in the UI shows its **source and date**. No number without a `Source`.
- Hotspots with `demo: true` show the label «ДЕМО-данные» until replaced.
- Verified so far (use these): Almaty 2026 police data via BES.media — **5 682 accidents, 49 deaths, 6 427 injured**;
  the most common cause is **breaking maneuvering rules** (≈ half). Street data from the same source:
  **Толе би — 118 ДТП, 1 погибший, 123 пострадавших; Аль-Фараби — 82 ДТП, 4 погибших, 93 пострадавших**.
- Scooters (from 25.08.2026): no sidewalks/footpaths; bike paths & bike lanes, else right edge of the road / shoulder;
  on the roadway — licence + helmet. Almaty **rental** scooter limits (akimat, from 06.07.2026): 15 km/h bike paths,
  10 km/h sidewalks & roads, 6 km/h near schools & hospitals. Word it as rental limits.
- Rule point numbers and fines stay placeholders until the content team verifies them (Приказ МВД № 534, КоАП РК).

### Trainer logic
- Session = N scenarios from a chosen set (all / zone / weak categories / category). Weak-category sets use the progress engine.
- Timer starts when the scene is shown; **reaction time** = ms until an action is pressed. Timeout → recorded as wrong with `timedOut: true`.
- Result screen plays the outcome animation for the chosen action, then shows correct action, explanation, rule, fine (МРП + ₸), consequence.
- Summary: score, average reaction time (correct answers only, and overall), per-category bars, «Повторить ошибки».

### Evaluation (pre / post) — for the final report
- **Profile** (once, before pre-test): driving experience (none / < 2 years / more), age group, main mode (car / scooter / walking). Anonymous `participantId` (random UUID).
- **Pre-test** = set A (10 scenarios, timer forced on). **Post-test** = set B (10 different scenarios, same category balance). Post-test unlocks after at least one training session.
- **Results**: score before → after, avg reaction time before → after, per-category before/after.
- **SUS survey** (10 standard items, 1–5). Score: odd items (x−1), even items (5−x), sum × 2.5 → 0–100. Optional comment.
- **Export** (results screen): JSON (full records) and CSV (one row per answer: participantId, phase, scenarioId, category, action, correct, reactionMs, timedOut, ts).
- **Team report** `/almaty/report?team=1`: import many exported JSON files (from different testers' devices) → aggregate table + charts: mean pre vs post score, mean reaction time, per category, SUS mean, N participants. Export aggregate CSV. This is what goes into the defense.
- All of this is pure functions in `src/logic/evaluation.ts` with tests (SUS scoring, aggregation, CSV format).

### Storage
Same storage module; new keys under `almaty`: `{ profile, sessions[], assessments: { pre?, post? }, sus? }`. Reset clears them too.

### Build order (Almaty)
- [x] Types + sample data (6 sourced city/hotspot entries incl. 2 real hotspots, 20 scenarios split A/B, 5 scooter tasks) + validate script covers them
- [x] Registry: scooter, bus/BRT lane, bike lane/path/sidewalk strips, courtyard exit
- [x] Trainer: start → timed situation → result (outcome animation) → summary
- [x] Evaluation: profile → pre → (training) → post → results → SUS → export
- [x] Team report with JSON import + aggregate charts
- [x] Section home, hotspot map + place card («Тренировать эту зону»)
- [x] Scooters: rules overview + "Где можно ехать?" task + scooter scenarios
- [x] Mobile layout (situation + result 2×2 buttons, map bottom sheet, before/after)