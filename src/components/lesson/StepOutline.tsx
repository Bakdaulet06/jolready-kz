import { useState } from "react";
import { Link } from "react-router-dom";
import { useProgress } from "../../ProgressContext.ts";
import { useT } from "../../i18n/useT.ts";
import { reference, scenarioById } from "../../data/index.ts";
import {
  lessonDone, lessonEntryStep, lessonStepStates, stepPath, stepPosition, testResult, testUnlocked,
} from "../../logic/progress.ts";
import { lessonMaterials } from "../../logic/materials.ts";
import { formatKzt } from "../../logic/money.ts";
import Icon from "../ui/Icon.tsx";
import ProgressBar from "../ui/ProgressBar.tsx";
import SearchInput from "../ui/SearchInput.tsx";
import StepStatusDot from "../ui/StepStatusDot.tsx";
import { stepLabel } from "./stepLabel.ts";
import type { Lesson, Module, Step } from "../../types.ts";

type Props = { module: Module; lesson: Lesson; step: Step };

const TAB = "py-3 px-4 border-b-2 font-label text-label-md flex items-center justify-center gap-2";

/** Left pane of the step screen: the module programme (with search) or the lesson's reference materials. */
export default function StepOutline({ module, lesson, step }: Props) {
  const { t } = useT();
  const [tab, setTab] = useState<"program" | "materials">("program");
  return (
    <section
      aria-label={t("outline.label")}
      className="order-last lg:order-none w-full lg:w-80 shrink-0 border-t lg:border-t-0 lg:border-r border-light-outline-variant bg-light-surface-container-lowest flex flex-col"
    >
      <div className="grid grid-cols-2 border-b border-light-outline-variant" role="tablist">
        {(["program", "materials"] as const).map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`${TAB} ${tab === id ? "border-warning text-light-on-surface" : "border-transparent text-light-on-surface-variant hover:text-light-on-surface"}`}
          >
            <Icon name={id === "program" ? "format_list_bulleted" : "description"} size={18} />
            <span>{t(`outline.${id}`)}</span>
          </button>
        ))}
      </div>
      {tab === "program" ? <Program module={module} lesson={lesson} step={step} /> : <Materials lesson={lesson} />}
    </section>
  );
}

function Program({ module, lesson, step }: Props) {
  const { t, pick } = useT();
  const { steps } = useProgress();
  const [query, setQuery] = useState("");
  const pos = stepPosition(lesson, step.id);
  const q = query.trim().toLowerCase();

  const rowLabel = (s: Step) => `${s.id} ${stepLabel(s, t, pick, true)}`;
  const matches = q
    ? module.lessons.flatMap((l) => l.steps.filter((s) => rowLabel(s).toLowerCase().includes(q) || pick(l.title).toLowerCase().includes(q)).map((s) => ({ l, s })))
    : [];

  return (
    <div className="p-4 flex flex-col gap-4">
      <SearchInput value={query} onChange={setQuery} placeholder={t("outline.search")} label={t("outline.searchLabel")} />

      <div className="p-3.5 rounded border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="font-label text-label-sm text-light-on-surface truncate">
            {t("outline.moduleBox", { n: module.number, title: pick(module.title) })}
          </span>
          <span className="font-mono text-label-sm text-light-on-surface tabular-nums">
            {pos.index + 1}/{pos.total}
          </span>
        </div>
        <ProgressBar value={pos.percent} tone="warning" track="framed" />
      </div>

      {q ? (
        <div className="flex flex-col gap-1">
          {matches.length === 0 && <p className="font-body text-body-sm text-light-on-surface-variant px-2">{t("outline.noResults")}</p>}
          {matches.map(({ l, s }) => (
            <StepRow key={s.id} module={module} lesson={l} step={s} active={s.id === step.id} label={rowLabel(s)} />
          ))}
        </div>
      ) : (
        <>
          {module.lessons.map((l) =>
            l.id === lesson.id ? (
              <div key={l.id} className="rounded border border-warning bg-light-surface-container-lowest overflow-hidden">
                <div className="w-full p-3 bg-warning-container text-on-warning-container flex items-center justify-between gap-2 border-b border-warning">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <StepStatusDot state={lessonDone(l, steps) ? "done" : "current"} size="md" />
                    <span className="font-label text-label-md">
                      {l.number} {pick(l.title)}
                    </span>
                  </div>
                  <span className="font-mono text-label-sm tabular-nums">
                    {pos.index + 1}/{pos.total}
                  </span>
                </div>
                <div className="relative py-3 px-4 flex flex-col gap-1">
                  <div className="absolute left-6 top-5 bottom-5 w-px bg-light-outline-variant" aria-hidden="true" />
                  {l.steps.map((s) => (
                    <StepRow key={s.id} module={module} lesson={l} step={s} active={s.id === step.id} label={rowLabel(s)} />
                  ))}
                </div>
              </div>
            ) : (
              <OtherLesson key={l.id} module={module} lesson={l} />
            ),
          )}
          <TestRow module={module} />
        </>
      )}
    </div>
  );
}

/** One step in the outline: done ✓, the open step (yellow), open circle or lock. */
function StepRow({ module, lesson, step, active, label }: { module: Module; lesson: Lesson; step: Step; active: boolean; label: string }) {
  const { steps } = useProgress();
  const state = lessonStepStates(lesson, steps)[step.id];
  if (active) {
    return (
      <div className="relative z-10 py-2 px-2 rounded bg-warning-container text-on-warning-container flex items-center gap-3" aria-current="step">
        <StepStatusDot state="current" />
        <span className="font-label text-label-sm">{label}</span>
      </div>
    );
  }
  const dot = state === "current" ? "open" : state;
  if (state === "locked") {
    return (
      <div className="relative z-10 py-2 px-2 rounded flex items-center gap-3 text-light-on-surface-variant" aria-disabled="true">
        <StepStatusDot state="locked" />
        <span className="font-body text-body-sm">{label}</span>
      </div>
    );
  }
  return (
    <Link
      to={stepPath({ module, lesson, step })}
      className={`relative z-10 py-2 px-2 rounded flex items-center gap-3 hover:bg-light-surface-container-low ${state === "done" ? "text-light-on-surface" : "text-light-on-surface-variant"}`}
    >
      <StepStatusDot state={dot} />
      <span className="font-body text-body-sm">{label}</span>
    </Link>
  );
}

function OtherLesson({ module, lesson }: { module: Module; lesson: Lesson }) {
  const { pick } = useT();
  const { steps } = useProgress();
  const entry = lessonEntryStep(lesson, steps);
  const done = lesson.steps.filter((s) => steps[s.id]?.done).length;
  return (
    <Link
      to={entry ? stepPath({ module, lesson, step: entry }) : `/lessons/${module.id}`}
      className="p-3 rounded border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low flex items-center justify-between gap-2 text-light-on-surface"
    >
      <span className="flex items-center gap-2.5 min-w-0">
        <StepStatusDot state={lessonDone(lesson, steps) ? "done" : "open"} size="md" />
        <span className="font-label text-label-md">
          {lesson.number} {pick(lesson.title)}
        </span>
      </span>
      <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
        {done}/{lesson.steps.length}
      </span>
    </Link>
  );
}

function TestRow({ module }: { module: Module }) {
  const { t } = useT();
  const { steps } = useProgress();
  if (module.test.length === 0) return null;
  const open = testUnlocked(module, steps);
  const r = testResult(module, steps);
  const inner = (
    <>
      <span className="flex items-center gap-2.5">
        {open ? <StepStatusDot state={r.passed ? "done" : "open"} size="md" /> : <Icon name="lock" size={18} />}
        <span className="font-label text-label-md">{t("outline.test")}</span>
      </span>
      <span className="font-mono text-label-sm tabular-nums">
        {r.correct}/{r.total}
      </span>
    </>
  );
  const cls = "p-3 rounded border border-light-outline-variant flex items-center justify-between gap-2";
  return open ? (
    <Link to={`/lessons/${module.id}/test`} className={`${cls} bg-light-surface-container-lowest hover:bg-light-surface-container-low text-light-on-surface`}>
      {inner}
    </Link>
  ) : (
    <div className={`${cls} bg-light-surface-container-low text-light-on-surface-variant`}>{inner}</div>
  );
}

function Materials({ lesson }: { lesson: Lesson }) {
  const { t, pick } = useT();
  const m = lessonMaterials(lesson, reference, scenarioById);
  const signs = reference.signs.filter((s) => m.signs.includes(s.id));
  const rules = reference.rules.filter((r) => m.rules.includes(r.id));
  const fines = reference.fines.filter((f) => m.fines.includes(f.id));

  if (!signs.length && !rules.length && !fines.length) {
    return <p className="p-4 font-body text-body-sm text-light-on-surface-variant">{t("outline.noMaterials")}</p>;
  }

  const group = (title: string, rows: { id: string; to: string; code: string; text: string }[]) =>
    rows.length > 0 && (
      <div className="flex flex-col gap-1.5">
        <span className="font-label text-label-sm text-light-on-surface-variant px-1">{title}</span>
        {rows.map((r) => (
          <Link
            key={r.id}
            to={r.to}
            className="p-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low flex items-start gap-2.5"
          >
            <span className="font-mono text-label-sm text-light-on-surface-variant shrink-0 pt-0.5">{r.code}</span>
            <span className="font-body text-body-sm text-light-on-surface">{r.text}</span>
          </Link>
        ))}
      </div>
    );

  return (
    <div className="p-4 flex flex-col gap-4">
      {group(
        t("outline.signs"),
        signs.map((s) => ({ id: s.id, to: `/ref/signs/${s.id}`, code: s.number, text: pick(s.name) })),
      )}
      {group(
        t("outline.rules"),
        rules.map((r) => ({ id: r.id, to: `/ref/rules/${r.id}`, code: r.number, text: pick(r.title) })),
      )}
      {group(
        t("outline.fines"),
        fines.map((f) => ({
          id: f.id,
          to: `/ref/fines/${f.id}`,
          code: f.mrp !== undefined ? t("money.mrp", { n: f.mrp }) : "—",
          text: f.mrp !== undefined ? `${pick(f.violation)} · ${formatKzt(f.mrp)}` : pick(f.violation),
        })),
      )}
    </div>
  );
}
