import { lazy, Suspense } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { useT } from "../i18n/useT.ts";
import { almaty as content, almatyScenarioById, hotspotById } from "../data/index.ts";
import { trainingPool } from "../logic/trainer.ts";
import SceneRenderer from "../components/scene/SceneRenderer.tsx";
import SourceNote, { DemoBadge } from "../components/almaty/SourceNote.tsx";
import Icon from "../components/ui/Icon.tsx";

const MiniMap = lazy(() => import("../components/scenario/MiniMap.tsx"));

const CARD = "rounded border border-light-outline-variant bg-light-surface-container-lowest p-4 flex flex-col gap-3";

/** Place card (design tpl-almaty-place): numbers with source, causes, typical situation, mini-map, «Тренировать эту зону». */
export default function AlmatyPlace() {
  const { t, pick, plural } = useT();
  const { placeId = "" } = useParams();
  const place = hotspotById(placeId);
  if (!place) return <Navigate to="/almaty/map" replace />;

  const pool = new Set(trainingPool(content.scenarios).map((s) => s.id));
  const trainable = place.scenarioIds.filter((id) => pool.has(id));
  // The typical situation drawn from the zone's first training situation (a still picture, no answer shown;
  // never set B, so the post-test stays unseen).
  const example = trainable.length ? almatyScenarioById(trainable[0]) : undefined;
  const name = pick(place.name);
  const numbers = [
    { value: place.stats.accidents, label: t("almaty.place.accidents", { period: pick(place.stats.period) }) },
    { value: place.stats.deaths, label: t("almaty.place.deaths") },
    { value: place.stats.injured, label: t("almaty.place.injured") },
  ];
  const shares = place.causes.some((c) => c.share !== undefined);

  return (
    <div className="max-w-5xl w-full mx-auto px-4 md:px-8 py-6 flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-light-outline-variant">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/almaty/map"
            className="px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low font-label text-label-sm text-light-on-surface flex items-center gap-1"
          >
            <Icon name="arrow_back" size={16} />
            <span>{t("almaty.place.back")}</span>
          </Link>
          <h1 className="font-headline text-headline-md text-light-on-surface">{name}</h1>
          {place.demo && <DemoBadge />}
        </div>
        {place.district && (
          <span className="px-2.5 py-1 rounded bg-warning-container border border-warning font-mono text-label-sm text-on-warning-container">{pick(place.district)}</span>
        )}
      </header>

      <div className="grid grid-cols-12 gap-5 items-start">
        <div className="col-span-12 lg:col-span-7 flex flex-col gap-4">
          <section className={CARD}>
            <div className="grid grid-cols-3 gap-3">
              {numbers.map((n) => (
                <div key={n.label} className="p-3 rounded bg-light-surface-container-low flex flex-col">
                  <span className="font-mono text-headline-md text-light-on-surface tabular-nums">{n.value}</span>
                  <span className="font-body text-body-sm text-light-on-surface-variant">{n.label}</span>
                </div>
              ))}
            </div>
            <SourceNote source={place.stats.source} />
          </section>

          <section className={CARD}>
            <h2 className="font-headline text-title-md text-light-on-surface">{t("almaty.place.causes")}</h2>
            {shares ? (
              <div className="flex flex-col gap-2.5">
                {place.causes.map((c) => (
                  <div key={c.label.ru} className="flex flex-col gap-1">
                    <div className="flex justify-between gap-3 font-label text-label-sm text-light-on-surface">
                      <span>{pick(c.label)}</span>
                      {c.share !== undefined && <span className="font-mono tabular-nums">{c.share}%</span>}
                    </div>
                    {c.share !== undefined && (
                      <div
                        className="w-full h-2 rounded-full bg-light-surface-container-low overflow-hidden"
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={c.share}
                        aria-label={pick(c.label)}
                      >
                        <div className="h-full rounded-full bg-warning" style={{ width: `${c.share}%` }} />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              // The source gives no shares: the causes are listed, never given made-up percentages.
              <ul className="flex flex-col gap-1.5 font-body text-body-md text-light-on-surface list-disc pl-5">
                {place.causes.map((c) => (
                  <li key={c.label.ru}>{pick(c.label)}</li>
                ))}
              </ul>
            )}
          </section>

          <section className={CARD}>
            <h2 className="font-headline text-title-md text-light-on-surface">{t("almaty.place.typical")}</h2>
            <p className="font-body text-body-md text-light-on-surface-variant">{pick(place.typicalSituation)}</p>
            {example && (
              <div className="w-full max-w-sm mx-auto rounded border border-light-outline-variant overflow-hidden">
                <SceneRenderer scene={example.scene} label={pick(example.prompt)} />
              </div>
            )}
          </section>
        </div>

        <aside className="col-span-12 lg:col-span-5 flex flex-col gap-4">
          <div className={CARD}>
            <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">{t("almaty.place.onMap")}</span>
            <Suspense fallback={<div className="h-[150px] rounded border border-light-outline-variant bg-light-surface-container-low" />}>
              <MiniMap lat={place.lat} lng={place.lng} label={t("scenario.mapLabel", { place: name })} />
            </Suspense>
            {place.verify && <span className="font-body text-body-sm text-light-on-surface-variant">{t("almaty.place.approx")}</span>}
          </div>

          <div className="rounded border border-warning bg-warning-container p-4 flex flex-col gap-3">
            <span className="font-headline text-title-md text-on-warning-container">{plural("almaty.place.count", trainable.length)}</span>
            <p className="font-body text-body-sm text-on-warning-container">{t(trainable.length ? "almaty.place.ctaText" : "almaty.place.noTraining")}</p>
            {trainable.length > 0 && (
              <Link
                to={`/almaty/train?zone=${place.id}`}
                className="w-full py-3 px-4 rounded bg-warning text-on-warning font-label text-label-md flex items-center justify-center gap-2"
              >
                <Icon name="play_arrow" size={18} />
                <span>{t("almaty.place.train")}</span>
              </Link>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
