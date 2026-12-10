// «Проверь себя» (design tpl-builder-quiz): the canvas is locked, the user taps participants in the order they pass,
// «Проверить» compares with the solver (two columns + why), «Ещё раз» starts over, «Показать анимацию» opens the
// result view already playing. The scene is the editor's (session), or comes from ?s= / ?preset=.
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Icon from "../../components/ui/Icon.tsx";
import { useT } from "../../i18n/useT.ts";
import { initialScene, saveSessionScene } from "../editor/useEditor.ts";
import { nameOf, type ConstructorScene } from "../model/scene.ts";
import { answerLength, canPick, grade, type Grade } from "../quiz/grade.ts";
import ConstructorCanvas from "../render/ConstructorCanvas.tsx";
import MessagePanel from "../result/MessagePanel.tsx";
import { resultRows, type ResultRow } from "../result/rows.ts";
import { solve } from "../solver/index.ts";
import type { L10n } from "../../types.ts";
import ModeToggle from "./ModeToggle.tsx";

const SECONDARY =
  "rounded border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low font-label text-label-sm text-light-on-surface flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-light-surface-container-lowest";
const PRIMARY = "rounded bg-warning text-on-warning font-label flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed";

export default function QuizMode() {
  const { t, plural } = useT();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const scene = useMemo(() => initialScene(params), [params]);
  const result = useMemo(() => solve(scene), [scene]);
  const steps = useMemo(() => (result.ok ? result.steps.map((s) => s.participants) : []), [result]);
  const [picks, setPicks] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);

  // «Показать анимацию» and the mode switch must open this same scene, also when it came from a link.
  useEffect(() => saveSessionScene(scene), [scene]);

  const total = answerLength(steps);
  const graded = checked ? grade(steps, picks) : null;
  const wrong = graded ? graded.picks.filter((p) => !p.correct).map((p) => p.id) : [];
  const tap = (id: string) => {
    if (!checked && canPick(steps, picks, id)) setPicks((p) => [...p, id]);
  };
  const retry = () => {
    setPicks([]);
    setChecked(false);
  };

  return (
    <main className="flex-1 min-w-0 px-4 md:px-6 py-5 flex flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-light-outline-variant">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h1 className="font-headline text-headline-md text-light-on-surface">{t("builder.quiz.title")}</h1>
          <span className="font-body text-body-sm text-light-on-surface-variant">{t("builder.quiz.subtitle")}</span>
        </div>
        <ModeToggle current="quiz" />
      </header>

      <div className="flex flex-col lg:flex-row items-start gap-5">
        <section className="flex-1 min-w-0 w-full flex flex-col gap-3" aria-label={t("builder.quiz.canvasLabel")}>
          <div className="rounded border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Icon name="lock" size={18} className="text-warning" />
              <span className="font-label text-label-md text-light-on-surface">{t("builder.quiz.instruction")}</span>
            </div>
            {result.ok && (
              <span className="px-2 py-0.5 rounded border border-light-outline-variant bg-light-surface-container-lowest font-mono text-label-sm text-light-on-surface-variant">
                {plural("builder.solve.participants", total)}
              </span>
            )}
          </div>

          <div className="rounded border border-light-outline-variant bg-light-surface-container-lowest p-3">
            <div className="w-full rounded border border-light-outline-variant bg-light-surface-container-low overflow-hidden">
              <ConstructorCanvas
                scene={scene}
                label={t("builder.quiz.canvasLabel")}
                badges={Object.fromEntries(picks.map((id, i) => [id, i + 1]))}
                highlight={result.ok ? wrong : []}
                onSelectParticipant={result.ok && !checked ? tap : undefined}
              />
            </div>
          </div>
        </section>

        {!result.ok ? (
          <MessagePanel result={result} onEdit={() => navigate("/builder")} />
        ) : (
          <aside
            aria-label={t("builder.quiz.label")}
            className="w-full lg:w-[360px] shrink-0 rounded border border-light-outline-variant bg-light-surface-container-lowest p-4 flex flex-col gap-4"
          >
            {graded ? (
              <QuizResult
                scene={scene}
                steps={steps}
                graded={graded}
                rows={resultRows(scene, result)}
                onRetry={retry}
                onAnimate={() => navigate("/builder/solve", { state: { autoplay: true } })}
              />
            ) : (
              <>
                <div className="flex items-center justify-between border-b border-light-outline-variant pb-3">
                  <h2 className="font-headline text-title-md text-light-on-surface">{t("builder.quiz.yourOrder")}</h2>
                  <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                    {picks.length} / {total}
                  </span>
                </div>
                <ol className="flex flex-col gap-2 min-h-[120px]" aria-live="polite">
                  {picks.length === 0 ? (
                    <p className="font-body text-body-sm text-light-on-surface-variant">{t("builder.quiz.pickHint")}</p>
                  ) : (
                    picks.map((id, i) => (
                      <li key={id} className="p-2.5 rounded border border-light-outline-variant bg-light-surface-container-low flex items-center justify-between font-mono text-label-sm">
                        <span>
                          {i + 1}. <ParticipantName scene={scene} id={id} long />
                        </span>
                        <span className="text-light-on-surface-variant">{t("builder.quiz.picked")}</span>
                      </li>
                    ))
                  )}
                </ol>
                <div className="flex items-center gap-2 pt-2 border-t border-light-outline-variant">
                  <button type="button" onClick={() => setPicks((p) => p.slice(0, -1))} disabled={picks.length === 0} className={`px-3 py-2.5 ${SECONDARY}`}>
                    <Icon name="undo" size={16} />
                    <span>{t("builder.quiz.undo")}</span>
                  </button>
                  <button type="button" onClick={() => setChecked(true)} disabled={picks.length < total} className={`flex-1 py-2.5 px-4 text-label-md ${PRIMARY}`}>
                    <Icon name="check_circle" size={18} />
                    <span>{t("builder.quiz.check")}</span>
                  </button>
                </div>
              </>
            )}
          </aside>
        )}
      </div>
    </main>
  );
}

/** «Машина B» / «Моя машина A» / «Пешеход» (long), or just the letter (short). */
function ParticipantName({ scene, id, long = false }: { scene: ConstructorScene; id: string; long?: boolean }) {
  const { t, pick } = useT();
  const p = scene.participants.find((x) => x.id === id);
  if (!p) return <>{id}</>;
  if (p.kind === "pedestrian") return <>{t("builder.canvas.pedestrian")}</>;
  if (!long) return <>{pick(nameOf(p))}</>;
  const key =
    p.kind === "emergency" || p.kind === "bus"
      ? `builder.canvas.${p.kind}`
      : p.isMe
        ? "builder.canvas.me"
        : p.kind === "scooter"
          ? "builder.canvas.scooter"
          : "builder.canvas.car";
  return <>{t(key, { label: p.label })}</>;
}

function QuizResult({
  scene,
  steps,
  graded,
  rows,
  onRetry,
  onAnimate,
}: {
  scene: ConstructorScene;
  steps: string[][];
  graded: Grade;
  rows: ResultRow[];
  onRetry: () => void;
  onAnimate: () => void;
}) {
  const { t, pick } = useT();
  // A step counts as solved when every position it stands for got one of its participants.
  const stepRight = steps.map((_, i) => graded.picks.filter((p) => p.expectedStep === i + 1).every((p) => p.correct));
  const why: L10n[] = [];
  for (const row of rows) for (const text of row.texts) if (!why.some((w) => w.ru === text.ru)) why.push(text);
  // Rule points cited anywhere in the solution, once each (as the design's «п. 13.9 ↗»).
  const ruleChips = rows
    .flatMap((r) => r.chips)
    .filter((c, i, all) => c.kind === "rule" && all.findIndex((x) => x.kind === "rule" && x.text === c.text) === i);

  return (
    <>
      <div className="flex items-center justify-between border-b border-light-outline-variant pb-3">
        <h2 className="font-headline text-title-md text-light-on-surface">{t("builder.quiz.result")}</h2>
        <span
          className={`px-2 py-0.5 rounded font-mono text-label-sm ${
            graded.allCorrect ? "bg-success-container text-on-success-container" : "bg-light-error-container text-light-on-error-container"
          }`}
        >
          {t("builder.quiz.score", { n: graded.correct, total: graded.total })}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="flex flex-col gap-2">
          <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">{t("builder.quiz.yours")}</span>
          {graded.picks.map((p, i) => (
            <div
              key={p.id}
              className={`p-2 rounded border font-mono text-label-sm flex items-center justify-between ${
                p.correct ? "border-success bg-success-container text-on-success-container" : "border-light-error bg-light-error-container text-light-on-error-container"
              }`}
            >
              <span>
                {i + 1}. <ParticipantName scene={scene} id={p.id} />
              </span>
              <Icon name={p.correct ? "check" : "close"} size={16} />
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-2">
          <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">{t("builder.quiz.correct")}</span>
          {steps.map((ids, i) => (
            <div
              key={i}
              className={`p-2 rounded border font-mono text-label-sm flex items-center justify-between ${
                stepRight[i] ? "border-success bg-success-container text-on-success-container" : "border-light-outline-variant bg-light-surface-container-low text-light-on-surface"
              }`}
            >
              <span>
                {i + 1}.{" "}
                {ids.map((id, k) => (
                  <span key={id}>
                    {k > 0 && t("builder.solve.and")}
                    <ParticipantName scene={scene} id={id} />
                  </span>
                ))}
              </span>
              <Icon name={stepRight[i] ? "done_all" : "arrow_forward"} size={16} className={stepRight[i] ? "" : "text-light-on-surface-variant"} />
            </div>
          ))}
        </div>
      </div>

      <div className="p-3 rounded border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-headline text-label-md text-light-on-surface">{t("builder.quiz.why")}</span>
          <span className="flex flex-wrap gap-2">
            {ruleChips.map((c) =>
              c.to ? (
                <Link key={c.text} to={c.to} className="font-mono text-label-sm text-light-on-surface-variant hover:underline">
                  {c.text} ↗
                </Link>
              ) : (
                <span key={c.text} className="font-mono text-label-sm text-light-on-surface-variant">
                  {c.text}
                </span>
              ),
            )}
          </span>
        </div>
        {why.map((w) => (
          <p key={w.ru} className="font-body text-body-sm text-light-on-surface-variant">
            {pick(w)}
          </p>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-light-outline-variant">
        <button type="button" onClick={onRetry} className={`py-2.5 px-3 ${SECONDARY}`}>
          <Icon name="replay" size={16} />
          <span>{t("builder.quiz.retry")}</span>
        </button>
        <button type="button" onClick={onAnimate} className={`py-2.5 px-2 text-label-sm whitespace-nowrap ${PRIMARY}`}>
          <Icon name="play_arrow" size={16} />
          <span>{t("builder.quiz.animate")}</span>
        </button>
      </div>
    </>
  );
}
