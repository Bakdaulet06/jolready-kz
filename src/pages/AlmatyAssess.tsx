import { useState } from "react";
import { useNavigate } from "react-router-dom";
import type { Profile } from "../types.ts";
import { useProgress } from "../ProgressContext.ts";
import { useT } from "../i18n/useT.ts";
import { almaty as content } from "../data/index.ts";
import { assessmentStage, type ProfileAnswers, type Stage } from "../logic/evaluation.ts";
import Button from "../components/ui/Button.tsx";
import Icon from "../components/ui/Icon.tsx";

const PICKED = "border-warning bg-warning-container text-on-warning-container";
const IDLE = "border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low text-light-on-surface";
const PRIMARY =
  "w-full py-3.5 px-5 rounded bg-warning hover:opacity-95 text-on-warning font-label text-label-lg flex items-center justify-center gap-2 transition-opacity duration-state-change disabled:opacity-40 disabled:cursor-not-allowed";

const EXPERIENCE: Profile["experience"][] = ["none", "lt2", "gt2"];
const AGES: Profile["age"][] = ["18-24", "25-34", "35-49", "50+"];
const MODES: { id: Profile["mode"]; icon: string }[] = [
  { id: "car", icon: "directions_car" },
  { id: "scooter", icon: "electric_scooter" },
  { id: "walk", icon: "directions_walk" },
];

/** Which of the three steps a stage is on (0 = pre-test, 1 = training, 2 = post-test, 3 = all done). */
const STEP_OF: Record<Stage, number> = { profile: 0, pre: 0, train: 1, post: 2, done: 3 };

/** Evaluation start (design tpl-almaty-assess): the three steps, the profile, and the next action. */
export default function AlmatyAssess() {
  const { t, plural } = useT();
  const navigate = useNavigate();
  const { almaty, startAssessment } = useProgress();
  const stage = assessmentStage(almaty);
  const step = STEP_OF[stage];
  const [answers, setAnswers] = useState<Partial<ProfileAnswers>>({});
  const complete = !!answers.experience && !!answers.age && !!answers.mode;

  const size = (set: "A" | "B") => content.scenarios.filter((s) => s.set === set).length;
  const progressOf = (phase: "pre" | "post") => {
    const test = almaty.assessments[phase];
    return test ? { done: test.answers.length, total: test.scenarioIds.length } : undefined;
  };

  const startPre = () => {
    if (!complete) return;
    startAssessment("pre", answers as ProfileAnswers);
    navigate("/almaty/assess/pre");
  };
  const startPost = () => {
    startAssessment("post");
    navigate("/almaty/assess/post");
  };

  const steps = [
    { title: t("almaty.assess.preTest"), text: t("almaty.assess.withTimer", { count: plural("almaty.trainer.count", size("A")) }), later: t("almaty.assess.next") },
    { title: t("almaty.assess.training"), text: t("almaty.assess.trainingText"), later: t("almaty.assess.next") },
    { title: t("almaty.assess.postTest"), text: t("almaty.assess.postText"), later: t("almaty.assess.final") },
  ];

  const choice = (picked: boolean, extra = "") =>
    `py-2.5 px-3 rounded border font-label text-label-sm transition-colors duration-state-change ${picked ? PICKED : IDLE} ${extra}`;

  return (
    <div className="max-w-4xl w-full mx-auto px-4 md:px-8 py-7 flex flex-col gap-6">
      <header className="flex flex-col gap-1.5 pb-4 border-b border-light-outline-variant">
        <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">{t("almaty.assess.kicker")}</span>
        <h1 className="font-headline text-headline-lg text-light-on-surface">{t("almaty.assess.title")}</h1>
        <p className="font-body text-body-md text-light-on-surface-variant">{t("almaty.assess.subtitle")}</p>
      </header>

      <ol aria-label={t("almaty.assess.stepsLabel")} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {steps.map((s, i) => {
          const current = i === step;
          const done = i < step;
          return (
            <li
              key={s.title}
              aria-current={current ? "step" : undefined}
              className={`p-4 rounded border flex flex-col gap-1.5 ${
                current ? "border-warning bg-warning-container" : done ? "border-success bg-success-container" : "border-light-outline-variant bg-light-surface-container-low"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`font-mono text-label-sm ${current ? "text-on-warning-container" : done ? "text-on-success-container" : "text-light-on-surface-variant"}`}>
                  {t("almaty.assess.step", { n: i + 1 })}
                </span>
                {current ? (
                  <span className="px-2 py-0.5 rounded bg-warning text-on-warning font-label text-label-sm">{t("almaty.assess.current")}</span>
                ) : done ? (
                  <span className="flex items-center gap-1 font-label text-label-sm text-on-success-container">
                    <Icon name="check" size={16} />
                    {t("almaty.assess.done")}
                  </span>
                ) : (
                  <span className="font-label text-label-sm text-light-on-surface-variant">{s.later}</span>
                )}
              </div>
              <span className={`font-headline text-title-md ${current ? "text-on-warning-container" : done ? "text-on-success-container" : "text-light-on-surface"}`}>
                {s.title}
              </span>
              <span className={`font-body text-body-sm ${current ? "text-on-warning-container" : done ? "text-on-success-container" : "text-light-on-surface-variant"}`}>
                {s.text}
              </span>
            </li>
          );
        })}
      </ol>

      {stage === "profile" && (
        <section aria-label={t("almaty.assess.profileLabel")} className="rounded border border-light-outline-variant bg-light-surface-container-lowest p-5 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant pb-3">
            <h2 className="font-headline text-title-md text-light-on-surface">{t("almaty.assess.profileTitle")}</h2>
            <span className="font-body text-body-sm text-light-on-surface-variant">{t("almaty.assess.profileNote")}</span>
          </div>

          <fieldset className="flex flex-col gap-2">
            <legend className="font-label text-label-md text-light-on-surface pb-2">{t("almaty.assess.experience")}</legend>
            <div className="grid grid-cols-3 gap-2">
              {EXPERIENCE.map((v) => (
                <button key={v} type="button" aria-pressed={answers.experience === v} onClick={() => setAnswers((a) => ({ ...a, experience: v }))} className={choice(answers.experience === v)}>
                  {t(`almaty.assess.exp.${v}`)}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="flex flex-col gap-2">
            <legend className="font-label text-label-md text-light-on-surface pb-2">{t("almaty.assess.age")}</legend>
            <div className="grid grid-cols-4 gap-2">
              {AGES.map((v) => (
                <button key={v} type="button" aria-pressed={answers.age === v} onClick={() => setAnswers((a) => ({ ...a, age: v }))} className={choice(answers.age === v, "font-mono")}>
                  {v.replace("-", "–")}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="flex flex-col gap-2">
            <legend className="font-label text-label-md text-light-on-surface pb-2">{t("almaty.assess.mode")}</legend>
            <div className="grid grid-cols-3 gap-2">
              {MODES.map(({ id, icon }) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={answers.mode === id}
                  onClick={() => setAnswers((a) => ({ ...a, mode: id }))}
                  className={choice(answers.mode === id, "flex items-center justify-center gap-1.5")}
                >
                  <Icon name={icon} size={18} />
                  <span>{t(`almaty.assess.modes.${id}`)}</span>
                </button>
              ))}
            </div>
          </fieldset>
        </section>
      )}

      <div className="flex flex-col gap-2">
        {stage === "profile" && (
          <button type="button" onClick={startPre} disabled={!complete} className={PRIMARY}>
            <Icon name="play_arrow" />
            <span>{t("almaty.assess.startPre", { n: size("A") })}</span>
          </button>
        )}
        {stage === "pre" && (
          <button type="button" onClick={() => navigate("/almaty/assess/pre")} className={PRIMARY}>
            <Icon name="play_arrow" />
            <span>{t("almaty.assess.continuePre", progressOf("pre") ?? { done: 0, total: size("A") })}</span>
          </button>
        )}
        {stage === "train" && (
          <>
            <p className="font-body text-body-md text-light-on-surface-variant">{t("almaty.assess.trainHint")}</p>
            <button type="button" onClick={() => navigate("/almaty/train")} className={PRIMARY}>
              <Icon name="fitness_center" />
              <span>{t("almaty.assess.toTrainer")}</span>
            </button>
            <Button variant="secondary" size="md" to="/almaty/assess/results">
              {t("almaty.assess.toResults")}
            </Button>
          </>
        )}
        {stage === "post" && (
          <button type="button" onClick={startPost} className={PRIMARY}>
            <Icon name="play_arrow" />
            <span>
              {almaty.assessments.post
                ? t("almaty.assess.continuePost", progressOf("post") ?? { done: 0, total: size("B") })
                : t("almaty.assess.startPost", { n: size("B") })}
            </span>
          </button>
        )}
        {stage === "done" && (
          <>
            <button type="button" onClick={() => navigate("/almaty/assess/results")} className={PRIMARY}>
              <Icon name="insights" />
              <span>{t("almaty.assess.toResults")}</span>
            </button>
            {!almaty.sus && (
              <Button variant="secondary" size="md" to="/almaty/assess/survey">
                {t("almaty.assess.toSurvey")}
              </Button>
            )}
            <p className="font-body text-body-sm text-light-on-surface-variant">{t("almaty.assess.nextParticipant")}</p>
          </>
        )}
        <span className="font-body text-body-sm text-light-on-surface-variant text-center">{t("almaty.dataNote")}</span>
      </div>
    </div>
  );
}
