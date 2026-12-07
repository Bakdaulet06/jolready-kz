# CLAUDE.md — JolReady KZ

## What this project is
JolReady KZ is an interactive driving-theory trainer for Kazakhstan (ПДД РК).
Most Kazakhstan ПДД apps are ticket-style tests (picture + 4 answers). JolReady makes learners
**act** in top-down road scenes: click cars in the order they pass, pick a lane, decide stop or go.
A wrong answer plays a short animation of the conflict, then shows the rule, the fine and the risk.

This is a **university final-project demo**, not a production app.
- Deadline: working demo in **4 days**.
- One developer, using Claude Code.
- No real content yet → build everything on **sample data**, swap in real data later
  without changing code.

## Demo scope (must work)
1. **Scenario trainer** (main feature): 4–5 scenarios, 3 interaction types: `order`, `lane`, `stopgo`.
2. **Real city mode**: 1–2 scenarios marked as real Almaty intersections, with a small OpenStreetMap
   mini-map + pin next to the scene.
3. **Lessons + quizzes**: 4 topics, short lesson text, 5 quiz questions per topic, every answer explained.
4. **"If you break it"**: every scenario and quiz answer shows the fine (in MRP/МРП) and the real-world risk.
5. **Readiness score**: dashboard with overall %, per-topic bars, and a "Review next" list.
6. **Kazakh / Russian switch** on every screen.

## Out of scope (do NOT build)
Login/auth, backend, database, admin panel, payments, AI features, videos, spaced repetition,
instructor dashboard, PWA/offline. Progress lives in `localStorage` only.
If something here seems needed, stop and ask instead of building it.

## Demo script (the app must support this exact path)
1. Open Dashboard → readiness is low, weakest topic is "Intersections".
2. Open the Intersections lesson → read → take its quiz.
3. Open a scenario → answer wrong on purpose → conflict animation → rule + fine + risk.
4. Retry → answer correctly → success state.
5. Open a Real Almaty scenario (scene + mini-map) → solve it.
6. Back to Dashboard → readiness has gone up.
7. Switch language to Kazakh → everything still works.
8. Home is a roadmap; finishing a step marks it done and moves "current" to the next step.

Also needed: a "Reset progress" button (Dashboard or settings) so the demo can be restarted.

## Tech stack
- React 18 + Vite + TypeScript
- React Router (pages)
- Tailwind CSS for styling
- framer-motion for scene animations
- react-leaflet + leaflet for the mini-map (OpenStreetMap tiles)
- i18n: a small custom hook over JSON files (no i18n library needed)
- Vitest for unit tests of pure logic (scoring, answer checking)

Commands:
```
npm install
npm run dev       # local dev server
npm run build     # production build (must pass before any demo)
npm run test      # vitest
npm run lint
```

## Folder structure
```
src/
  main.tsx
  App.tsx                 # router + layout + language switch in header
  pages/
    Dashboard.tsx         # readiness %, topic bars, Review next, links, Reset progress
    Topics.tsx            # list of 4 topics
    Lesson.tsx            # /lesson/:topicId  → lesson text + "Start quiz"
    Quiz.tsx              # /quiz/:topicId
    Scenarios.tsx         # list of scenarios, real ones tagged "Almaty"
    Scenario.tsx          # /scenario/:id → ScenarioPlayer
  components/
    scene/
      SceneRenderer.tsx   # draws roads, lanes, signs, lights, cars from JSON (SVG)
      Car.tsx
      Sign.tsx
      TrafficLight.tsx
    ScenarioPlayer.tsx    # interaction + checking + feedback flow
    FeedbackPanel.tsx     # rule, explanation, fine, risk
    MiniMap.tsx           # react-leaflet map with pin + OSM attribution
    ReadinessCard.tsx
    TopicBar.tsx
    LanguageSwitch.tsx
  data/
    topics.json
    lessons.json
    quizzes.json
    scenarios.json
  i18n/
    ru.json               # UI strings
    kz.json
    useT.ts               # hook: t("key"), and pick(localizedField)
  logic/
    checkAnswer.ts        # pure functions, unit-tested
    readiness.ts          # pure functions, unit-tested
    storage.ts            # localStorage read/write + reset
  types.ts                # all shared types
```

## Data model (all content is data — never hard-code content in components)
Every user-facing content string is localized: `{ "ru": "...", "kz": "..." }`.

```ts
type L10n = { ru: string; kz: string };
type TopicId = "signs" | "intersections" | "overtaking" | "pedestrians";

type Topic = { id: TopicId; title: L10n; icon: string };

type Lesson = { topicId: TopicId; title: L10n; body: L10n[] /* paragraphs */; keyRules: L10n[] };

type QuizQuestion = {
  id: string; topicId: TopicId;
  question: L10n; image?: string;
  options: L10n[]; correctIndex: number;
  explanation: L10n;
  rule: string;            // ПДД article, e.g. "п. 13.11"
  fine?: L10n;             // e.g. { ru: "5 МРП", kz: "5 АЕК" }
  risk?: L10n;
};

type Scenario = {
  id: string; topicId: TopicId;
  title: L10n; prompt: L10n;
  type: "order" | "lane" | "stopgo";
  real?: { place: L10n; lat: number; lng: number };   // present = Real Almaty scenario
  scene: Scene;
  answer:
    | { type: "order"; order: string[] }               // car ids in passing order
    | { type: "lane"; laneId: string }
    | { type: "stopgo"; action: "stop" | "go" };
  wrongAnimation?: "collision" | "nearMiss";
  explanation: L10n; rule: string; fine: L10n; risk: L10n;
  sample?: boolean;                                    // true = placeholder content
};

type Scene = {
  layout: "cross" | "T" | "straight";                  // keep 3 layouts only
  roads: { id: string; dir: "NS" | "EW"; lanes: number; main?: boolean }[];
  signs: { kind: "mainRoad" | "giveWay" | "stop" | "noEntry"; at: "N" | "S" | "E" | "W" }[];
  light?: { at: "N" | "S" | "E" | "W"; state: "red" | "yellow" | "green" }[];
  cars: { id: string; from: "N" | "S" | "E" | "W"; turn: "straight" | "left" | "right";
          lane?: number; color: string; isPlayer?: boolean; label: string }[];
  lanes?: { id: string; label: L10n }[];               // selectable lanes for type "lane"
  crosswalks?: { at: "N" | "S" | "E" | "W"; pedestrian?: boolean }[]; // zebra on that approach
};
```

Scene conventions (the renderer relies on these):
- `cross` = NS road × EW road. `T` = EW through road + a stem going S. `straight` = one road, no junction.
- `roads[].lanes` = total lanes, both directions together (2 = one lane each way).
- `at` on signs, lights and crosswalks = the approach from that side (applies to traffic arriving from there).
- `cars[].lane` = lane number in the car's own direction, 1 = leftmost (next to the centre line).
- `lanes[]` for type `lane` are listed left to right in the player's direction (`l1` = leftmost).
- Topic, Lesson and QuizQuestion also take `sample?: boolean`.

Scenes are **drawn by `SceneRenderer` from JSON** (pure SVG, viewBox `0 0 400 400`), so no designer
SVGs are needed. Later a designer can improve visuals inside the renderer without touching data.

## Scenario player behaviour
- `order`: user taps cars one by one → numbered badges appear on tapped cars → "Check" button.
  "Undo" removes the last tap.
- `lane`: lanes are clickable highlighted areas → tap one → "Check".
- `stopgo`: two big buttons, Stop / Go.
- On **wrong**: animate cars along their paths (framer-motion) in the user's order → cars meet →
  red flash/shake (`collision`) → show FeedbackPanel in red.
- On **correct**: animate cars passing in the correct order → green state → FeedbackPanel in green.
- FeedbackPanel always shows: explanation, rule article, fine, risk. Buttons: "Try again", "Next".
- Record each attempt in storage (see below). Only the **first attempt** per session counts toward
  readiness, so retrying doesn't inflate the score: later attempts are saved with `retry: true`.
  A correct retry still marks the roadmap step done.
- Real scenarios: layout is scene on the left, MiniMap on the right (stacked on mobile), with the
  place name as a title and a "Real place · Almaty" tag.

## Readiness score (logic/readiness.ts — keep pure + tested)
- Store attempts: `{ itemId, kind: "quiz" | "scenario", topicId, correct, ts }`.
- Per topic: use the **last 10 attempts** for that topic. Scenario attempts weigh **2**, quiz attempts **1**.
  `topicScore = sum(weight * correct) / sum(weight)` → 0–100. No attempts → 0.
- Overall readiness = average of the 4 topic scores (rounded).
- Topic bar colour: ≥ 75 green, 50–74 yellow, < 50 red.
- "Review next" = topics sorted by score ascending; show the 2 lowest with a link to lesson/scenario.
- Write tests: empty state, all correct, mixed weights, only last 10 counted.

## Storage (logic/storage.ts)
- One key: `jolready:v1` → `{ attempts: Attempt[], lessonsRead: TopicId[], lang: "ru" | "kz" }`.
  `Attempt.retry?: boolean` marks non-first tries. Saves without `lessonsRead` still load.
- Wrap every read/write in try/catch; on bad data, fall back to an empty state.
- `resetProgress()` clears attempts and lessons read but keeps the language.

## Roadmap (logic/roadmap.ts — pure + tested)
- Lesson step done = topic in `lessonsRead`. Quiz done = every question of the topic answered.
  Scenario done = any correct attempt (retries included).
- Current stage = first unfinished topic; current step = its first unfinished step. Nothing is locked.

## i18n
- Default language: Russian. Switch in the header, saved in storage.
- UI strings in `src/i18n/ru.json` / `kz.json`, accessed via `t("dashboard.title")`.
- Content strings come from data as `L10n`, accessed via `pick(field)`.
- No string literals in components for user-facing text. A missing key should render the key
  itself (so missing translations are visible during QA), not crash.
- If a Kazakh string is not available yet, put the Russian text prefixed with `[KZ] ` so it is obvious.

## Mini-map
- `react-leaflet` with OSM tiles: `https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png`.
- **Always show the attribution** "© OpenStreetMap contributors" (required by the OSM licence).
- Import `leaflet/dist/leaflet.css`. Fix the default marker icon (Vite asset import issue).
- Size ~300×220, zoom 17, not draggable in the demo (keep it simple).

## Sample data rules (IMPORTANT)
- There is **no real content yet**. Create sample data so every feature works:
  4 topics, 4 lessons, 5 quiz questions per topic (20), 5 scenarios
  (at least one of each type; 2 marked `real` with Almaty coordinates).
- Mark every sample item with `"sample": true` and prefix rule fields with `SAMPLE` (e.g. `"SAMPLE п. 13.11"`).
- Sample fines/rules are placeholders — **never present them as verified law**. Real content
  will be checked by the content team against the official ПДД РК text and replace the samples.
- In dev mode (`import.meta.env.DEV`) show a small "SAMPLE" badge on sample items.
- Real data must be droppable into `src/data/*.json` with **no code changes**.

## Design
The approved design is `design/jolready-design-v2.html` (minimal style).
- Every screen must match it: layout, spacing, colors, typography.
- Design tokens are the `:root` CSS variables in that file.
- Follow the 8 rules on its screen 9 ("Стиль"). Do NOT add shadows, gradients,
  emoji, decorative icons, colored icon tiles or colors not in the design.
- Home page = roadmap ("Путь"): topic stages, steps Lesson → Quiz → Scenarios,
  states done / current / upcoming computed from saved progress. Nothing is locked.
- Scene paths/arrows are shown only AFTER the user answers.

## Coding conventions
- TypeScript strict. Shared types only in `types.ts`.
- Function components + hooks. No class components, no Redux — React state + context is enough
  (a `ProgressContext` for attempts and language).
- Keep logic (checking answers, scoring, storage) in `src/logic/` as pure functions with tests.
- Small components; one component per file.
- No new dependencies beyond the stack above without asking.
- Don't over-engineer: this is a 4-day demo. Prefer simple and working over abstract and clever.

## Build order (follow this; check off as done)
**Day 1**
- [x] Vite + React + TS + Tailwind + Router setup, layout, header with language switch
- [x] `types.ts`, sample data files, i18n hook, storage
- [x] SceneRenderer (cross layout first), cars, signs  *(T and straight already render too)*
- [x] ScenarioPlayer for `order` type + checking + FeedbackPanel (no animation yet)

**Day 2**
- [x] Animations (correct pass + collision)
- [x] `lane` and `stopgo` types, T and straight layouts
- [x] Real scenario layout + MiniMap
- [x] Topics, Lesson and Quiz pages with explanations + fine + risk

**Day 3**
- [x] Readiness logic + tests, Dashboard (score, bars, Review next, Reset progress)  *(Dashboard = roadmap Home)*
- [x] Full Kazakh/Russian pass over all screens
- [x] Mobile layout polish

**Day 4**
- [ ] Run the demo script end to end, fix bugs
- [ ] `npm run build` passes, no console errors
- [ ] Freeze features. Only fixes after this point.

## Definition of done for the demo
- The demo script above works start to finish on laptop and phone, in both languages.
- No console errors, `npm run build` and `npm run test` pass.
- Reset progress returns the app to the start state for a clean demo.
