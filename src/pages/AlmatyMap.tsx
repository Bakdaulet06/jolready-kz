import { lazy, Suspense, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useT } from "../i18n/useT.ts";
import { almaty as content } from "../data/index.ts";
import { CAUSE_TAGS, filterByCause, rankHotspots, type CauseFilter, type RankBy } from "../logic/hotspots.ts";
import SourceNote, { DemoBadge } from "../components/almaty/SourceNote.tsx";

const HotspotMap = lazy(() => import("../components/almaty/HotspotMap.tsx"));

const CHIP_ON = "bg-warning-container border border-warning text-on-warning-container";
const CHIP_OFF = "border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low";

/** Hotspot map (design tpl-almaty-map): cause filter, OSM map with sized markers, ranked list → place card. */
export default function AlmatyMap() {
  const { t, pick } = useT();
  const navigate = useNavigate();
  const [cause, setCause] = useState<CauseFilter>("all");
  const [by, setBy] = useState<RankBy>("accidents");

  const ranked = rankHotspots(filterByCause(content.hotspots, cause), by);
  const anyDemo = content.hotspots.some((h) => h.demo);
  const open = (id: string) => navigate(`/almaty/map/${id}`);
  // Every number on this screen with its source (Facts rule): each distinct source once.
  const sources = [...new Map(ranked.map((h) => [`${h.stats.source.name.ru}|${h.stats.source.date}`, h.stats.source])).values()];

  return (
    <div className="w-full max-w-7xl mx-auto px-4 md:px-6 py-5 flex flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-light-outline-variant">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h1 className="font-headline text-headline-md text-light-on-surface">{t("almaty.map.title")}</h1>
          {anyDemo && <span className="font-body text-body-sm text-light-on-surface-variant">{t("almaty.map.demoNote")}</span>}
        </div>
        <div className="flex flex-wrap items-center gap-1" role="group" aria-label={t("almaty.map.filterLabel")}>
          {(["all", ...CAUSE_TAGS] as const).map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={cause === c}
              onClick={() => setCause(c)}
              className={`px-2.5 py-1 rounded font-label text-label-sm transition-colors duration-state-change ${cause === c ? CHIP_ON : CHIP_OFF}`}
            >
              {c === "all" ? t("almaty.map.all") : t(`almaty.cause.${c}`)}
            </button>
          ))}
        </div>
      </header>

      <div className="flex flex-col lg:flex-row items-stretch lg:items-start gap-5">
        <section className="flex-1 min-w-0 w-full rounded border border-light-outline-variant bg-light-surface-container-lowest p-3 flex flex-col gap-2">
          <Suspense fallback={<div className="h-[300px] md:h-[460px] rounded border border-light-outline-variant bg-light-surface-container-low" />}>
            <HotspotMap hotspots={ranked} by={by} label={t("almaty.map.title")} nameOf={(h) => pick(h.name)} onOpen={open} />
          </Suspense>
          <span className="font-body text-body-sm text-light-on-surface-variant px-1">{t("almaty.map.hint")}</span>
        </section>

        {/* Phone: the list reads as a bottom sheet under the map (design tpl-almaty-mobile). */}
        <aside className="w-full lg:w-[340px] shrink-0 rounded max-lg:rounded-t-lg max-lg:-mt-3 border border-light-outline-variant bg-light-surface-container-lowest p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 border-b border-light-outline-variant pb-2.5">
            <h2 className="font-headline text-title-md text-light-on-surface">{t("almaty.map.listTitle")}</h2>
            <div className="inline-flex rounded border border-light-outline-variant bg-light-surface-container-low p-0.5" role="group" aria-label={t("almaty.map.sortLabel")}>
              {(["accidents", "deaths"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={by === k}
                  onClick={() => setBy(k)}
                  className={`px-2 py-0.5 rounded font-label text-label-sm ${by === k ? CHIP_ON : "text-light-on-surface-variant border border-transparent"}`}
                >
                  {t(`almaty.map.by.${k}`)}
                </button>
              ))}
            </div>
          </div>

          {ranked.length === 0 ? (
            <p className="font-body text-body-sm text-light-on-surface-variant">{t("almaty.map.none")}</p>
          ) : (
            <ol className="flex flex-col gap-2">
              {ranked.map((h, i) => {
                const top = i === 0;
                return (
                  <li key={h.id}>
                    <Link
                      to={`/almaty/map/${h.id}`}
                      className={`p-3 rounded border text-left flex flex-col gap-1 transition-colors duration-state-change ${
                        top ? "border-warning bg-warning-container" : "border-light-outline-variant bg-light-surface-container-low hover:bg-light-surface-container"
                      }`}
                    >
                      <span className={`font-headline text-label-lg flex flex-wrap items-center gap-1.5 ${top ? "text-on-warning-container" : "text-light-on-surface"}`}>
                        <span>
                          {i + 1}. {pick(h.name)}
                        </span>
                        {h.demo && <DemoBadge />}
                      </span>
                      <span className={`font-mono text-label-sm tabular-nums ${top ? "text-on-warning-container" : "text-light-on-surface-variant"}`}>
                        {t("almaty.map.numbers", { a: h.stats.accidents, d: h.stats.deaths, i: h.stats.injured })}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          )}

          <div className="flex flex-col gap-1 pt-2 border-t border-light-outline-variant">
            {sources.map((s) => (
              <SourceNote key={`${s.name.ru}|${s.date}`} source={s} />
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
