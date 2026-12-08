import { Link } from "react-router-dom";
import { useT } from "../i18n/useT.ts";
import { course, scenarios } from "../data/index.ts";
import { stepPath } from "../logic/progress.ts";
import { situationList } from "../logic/situations.ts";
import Icon from "../components/ui/Icon.tsx";
import SampleBadge from "../components/ui/SampleBadge.tsx";
import type { L10n } from "../types.ts";

const ROW_ICON = (
  <span className="w-10 h-10 rounded border border-light-outline-variant bg-light-surface-container-low flex items-center justify-center shrink-0">
    <Icon name="alt_route" />
  </span>
);

/** Ситуации (design tpl-situations): every road-scene step of the lessons; tapping one opens it in its lesson. */
export default function Situations() {
  const { t, pick } = useT();
  const { items, upcoming } = situationList(course, scenarios);

  const almaty = (place?: L10n) =>
    place ? (
      <span className="ml-2 px-2 py-0.5 rounded border border-warning bg-warning-container text-on-warning-container font-label text-label-sm align-middle">
        {t("situations.almaty")}
      </span>
    ) : null;

  return (
    <div className="max-w-4xl w-full mx-auto px-4 md:px-8 py-8 flex flex-col gap-6">
      <header className="flex flex-col gap-1 pb-5 border-b border-light-outline-variant">
        <h1 className="font-headline text-headline-lg text-light-on-surface">{t("pages.situations")}</h1>
        <p className="font-body text-body-md text-light-on-surface-variant">{t("situations.subtitle")}</p>
      </header>

      {items.length === 0 && upcoming.length === 0 && (
        <p className="font-body text-body-md text-light-on-surface-variant">{t("situations.empty")}</p>
      )}

      <div className="flex flex-col gap-2.5">
        {items.map((x) => {
          const title = x.scenario ? pick(x.scenario.title) : x.step.type === "spotViolator" ? pick(x.step.prompt) : x.step.id;
          const where = t(x.final ? "situations.final" : "situations.step", { n: x.lesson.number, i: x.position });
          const kind = x.scenario ? t(`scenarioType.${x.scenario.type}`) : t(`stepTypes.${x.step.type}`);
          return (
            <Link
              key={x.step.id}
              to={stepPath(x)}
              className="w-full text-left p-4 rounded border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low flex items-center gap-4 transition-colors duration-state-change"
            >
              {ROW_ICON}
              <span className="flex-1 min-w-0 flex flex-col">
                <span className="font-title text-title-md text-light-on-surface">
                  {title}
                  {almaty(x.scenario?.real?.place)}
                  <SampleBadge sample={x.scenario?.sample ?? x.step.sample} />
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  {x.scenario?.real ? `${pick(x.scenario.real.place)} · ${where}` : where}
                </span>
              </span>
              <span className="font-label text-label-sm text-light-on-surface-variant hidden sm:inline">{kind}</span>
              <Icon name="chevron_right" className="text-light-on-surface-variant" />
            </Link>
          );
        })}

        {upcoming.map((s) => (
          <div key={s.id} className="p-4 rounded border border-light-outline-variant bg-light-surface-container-low flex items-center gap-4 opacity-70">
            {ROW_ICON}
            <span className="flex-1 min-w-0 flex flex-col">
              <span className="font-title text-title-md text-light-on-surface">
                {pick(s.title)}
                {almaty(s.real?.place)}
              </span>
              {s.real && <span className="font-body text-body-sm text-light-on-surface-variant">{pick(s.real.place)}</span>}
            </span>
            <span className="font-label text-label-sm text-light-on-surface-variant hidden sm:inline">{t(`scenarioType.${s.type}`)}</span>
            <span className="font-label text-label-sm text-light-on-surface-variant">{t("situations.soon")}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
