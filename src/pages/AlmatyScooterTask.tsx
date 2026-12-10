import { useState } from "react";
import { Link } from "react-router-dom";
import type { ScooterZoneId } from "../types.ts";
import { useProgress } from "../ProgressContext.ts";
import { useT } from "../i18n/useT.ts";
import { almaty as content } from "../data/index.ts";
import { checkZones, orderedZones, SCOOTER_UNIT, toggleZone, type ZoneCheck } from "../logic/scooters.ts";
import StreetZones from "../components/almaty/StreetZones.tsx";
import SourceNote from "../components/almaty/SourceNote.tsx";
import Icon from "../components/ui/Icon.tsx";
import Button from "../components/ui/Button.tsx";

const PRIMARY = "px-5 py-2.5 rounded bg-warning text-on-warning font-label text-label-md flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed";

/** «Где самокату можно ехать?» (design tpl-almaty-scooters-task): tap zones → «Проверить» → why → next task. */
export default function AlmatyScooterTask() {
  const { t, pick } = useT();
  const { answerStep } = useProgress();
  const tasks = content.scooterTasks;
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<ScooterZoneId[]>([]);
  const [checked, setChecked] = useState<{ correct: boolean; zones: ZoneCheck[] } | null>(null);
  const [results, setResults] = useState<boolean[]>([]);

  const restart = () => {
    setIndex(0);
    setPicked([]);
    setChecked(null);
    setResults([]);
  };
  const nameOf = (id: ScooterZoneId) => t(`almaty.zone.${id}`);

  if (index >= tasks.length) {
    const right = results.filter(Boolean).length;
    return (
      <div className="max-w-3xl w-full mx-auto px-4 md:px-8 py-7 flex flex-col gap-5">
        <section className="rounded border border-light-outline-variant bg-light-surface-container-lowest p-6 flex flex-col items-center text-center gap-3">
          <Icon name="electric_scooter" size={36} className="text-light-on-surface-variant" />
          <h1 className="font-headline text-headline-md text-light-on-surface">{t("almaty.scooterTask.doneTitle")}</h1>
          <p className="font-mono text-title-lg text-light-on-surface tabular-nums">{t("almaty.scooterTask.score", { right, total: tasks.length })}</p>
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            <Button variant="secondary" size="md" onClick={restart}>
              <Icon name="replay" size={18} />
              {t("almaty.scooterTask.again")}
            </Button>
            <Link to="/almaty/train?category=scooters2026" className={PRIMARY}>
              <span>{t("almaty.scooterTask.toSituations")}</span>
              <Icon name="arrow_forward" size={18} />
            </Link>
          </div>
        </section>
      </div>
    );
  }

  const task = tasks[index];
  const zones = orderedZones(task);
  const last = index === tasks.length - 1;

  const check = () => {
    const res = checkZones(task, picked);
    setChecked(res);
    setResults((r) => [...r, res.correct]);
    answerStep({ stepId: task.id, moduleId: SCOOTER_UNIT, weight: 1, correct: res.correct });
  };
  const next = () => {
    setIndex((i) => i + 1);
    setPicked([]);
    setChecked(null);
  };
  const allowedNames = zones.filter((z) => z.allowed).map((z) => nameOf(z.id).toLowerCase()).join(", ");

  return (
    <div className="max-w-5xl w-full mx-auto px-4 md:px-8 py-7 flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-light-outline-variant">
        <div className="flex flex-col gap-0.5">
          <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">
            {t("almaty.scooterTask.kicker", { n: index + 1, total: tasks.length })}
          </span>
          <h1 className="font-headline text-headline-md text-light-on-surface">{t("almaty.scooterTask.title")}</h1>
        </div>
        <span className="px-2.5 py-1 rounded bg-warning-container border border-warning font-label text-label-sm text-on-warning-container">
          {t("almaty.scooterTask.hint")}
        </span>
      </header>

      <section className="rounded border border-light-outline-variant bg-light-surface-container-lowest p-4 flex flex-col gap-4">
        {task.prompt && <p className="font-body text-body-md text-light-on-surface">{pick(task.prompt)}</p>}
        <div className="w-full rounded border border-light-outline-variant overflow-hidden">
          <StreetZones
            zones={zones.map((z) => z.id)}
            picked={picked}
            checked={checked?.zones}
            label={t("almaty.scooterTask.streetLabel")}
            nameOf={nameOf}
            verdictOf={(ok) => t(ok ? "almaty.scooterTask.yes" : "almaty.scooterTask.no")}
            pickedLabel={t("almaty.scooterTask.picked")}
            onToggle={checked ? undefined : (id) => setPicked((p) => toggleZone(p, id))}
          />
        </div>

        {checked && (
          <div
            className={`rounded border p-4 flex flex-col gap-2 ${
              checked.correct ? "border-success bg-success-container text-on-success-container" : "border-light-error bg-light-error-container text-light-on-error-container"
            }`}
            role="status"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-headline text-title-md">
                {t(checked.correct ? "almaty.scooterTask.right" : "almaty.scooterTask.wrong", { zones: allowedNames })}
              </span>
            </div>
            <p className="font-body text-body-md">{pick(task.explanation)}</p>
            <ul className="flex flex-col gap-1 font-body text-body-sm">
              {zones.map((z) => (
                <li key={z.id} className="flex items-start gap-1.5">
                  <Icon name={z.allowed ? "check_circle" : "block"} size={16} className="mt-0.5 shrink-0" />
                  <span>{pick(z.note)}</span>
                </li>
              ))}
            </ul>
            <SourceNote source={task.source} className="!text-inherit opacity-80" />
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to="/almaty/scooters" className="font-label text-label-sm text-light-on-surface-variant hover:text-light-on-surface flex items-center gap-1">
            <Icon name="arrow_back" size={16} />
            {t("almaty.scooterTask.rules")}
          </Link>
          {checked ? (
            <button type="button" onClick={next} className={PRIMARY}>
              <span>{t(last ? "almaty.scooterTask.finish" : "almaty.scooterTask.next")}</span>
              <Icon name="arrow_forward" size={18} />
            </button>
          ) : (
            <button type="button" onClick={check} disabled={picked.length === 0} className={PRIMARY}>
              <Icon name="check" size={18} />
              <span>{t("almaty.scooterTask.check")}</span>
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
