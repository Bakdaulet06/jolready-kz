import { Link } from "react-router-dom";
import { useProgress } from "../ProgressContext.ts";
import { useT } from "../i18n/useT.ts";
import { almaty as content } from "../data/index.ts";
import { assessmentStage, type Stage } from "../logic/evaluation.ts";
import { weakAreas } from "../logic/hotspots.ts";
import Icon from "../components/ui/Icon.tsx";
import SourceNote from "../components/almaty/SourceNote.tsx";

const ENTRIES = [
  { to: "/almaty/map", icon: "map", key: "map", accent: false },
  { to: "/almaty/train", icon: "timer", key: "trainer", accent: true },
  { to: "/almaty/scooters", icon: "electric_scooter", key: "scooters", accent: false },
  { to: "/almaty/assess", icon: "trending_up", key: "assess", accent: false },
] as const;

/** Banner text and target per evaluation stage (the design shows the first one). */
const BANNER: Record<Stage, { to: string }> = {
  profile: { to: "/almaty/assess" },
  pre: { to: "/almaty/assess" },
  train: { to: "/almaty/train" },
  post: { to: "/almaty/assess" },
  done: { to: "/almaty/assess/results" },
};

/** Almaty section home (design tpl-almaty): city stats with sources, the four subsections, weak areas. */
export default function AlmatyHome() {
  const { t, pick } = useT();
  const { almaty, attempts } = useProgress();
  const stage = assessmentStage(almaty);
  const banner = BANNER[stage];
  const weak = weakAreas(attempts);

  return (
    <div className="max-w-5xl w-full mx-auto px-4 md:px-8 py-7 flex flex-col gap-5">
      <header className="flex flex-col gap-1 pb-4 border-b border-light-outline-variant">
        <h1 className="font-headline text-headline-lg text-light-on-surface">{t("almaty.home.title")}</h1>
        <p className="font-body text-body-md text-light-on-surface-variant">{t("almaty.home.subtitle")}</p>
      </header>

      {(
        <section className="rounded border border-warning bg-warning-container p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Icon name={stage === "done" ? "trending_up" : "quiz"} size={22} className="text-on-warning-container" />
            <span className="font-label text-label-lg text-on-warning-container">{t(`almaty.home.banner.${stage}`)}</span>
          </div>
          <Link to={banner.to} className="px-4 py-2 rounded bg-warning text-on-warning font-label text-label-sm shrink-0">
            {t(`almaty.home.bannerCta.${stage}`)}
          </Link>
        </section>
      )}

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4" aria-label={t("almaty.home.statsLabel")}>
        {content.cityStats.map((s) => (
          <div key={s.id} className="rounded border border-light-outline-variant bg-light-surface-container-lowest p-3 md:p-4 flex flex-col justify-between gap-2">
            <span className="font-mono text-title-lg md:text-mono-lg text-light-on-surface tabular-nums">{s.value}</span>
            <span className="font-body text-body-sm md:text-body-md text-light-on-surface">{pick(s.label)}</span>
            <SourceNote source={s.source} className="pt-2 border-t border-light-outline-variant" />
          </div>
        ))}
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-4" aria-label={t("almaty.home.sectionsLabel")}>
        {ENTRIES.map((e) => (
          <Link
            key={e.key}
            to={e.to}
            className="p-5 rounded border border-light-outline-variant bg-light-surface-container-lowest hover:bg-warning-container hover:border-warning text-left flex items-center justify-between gap-4 transition-colors duration-state-change"
          >
            <div className="flex items-center gap-3.5">
              <div
                className={`w-11 h-11 rounded flex items-center justify-center shrink-0 ${
                  e.accent ? "bg-warning-container border border-warning text-on-warning-container" : "bg-light-surface-container-low text-light-on-surface"
                }`}
              >
                <Icon name={e.icon} size={24} />
              </div>
              <div className="flex flex-col">
                <span className="font-headline text-title-md text-light-on-surface">{t(`almaty.home.entry.${e.key}.title`)}</span>
                <span className="font-body text-body-sm text-light-on-surface-variant">{t(`almaty.home.entry.${e.key}.text`)}</span>
              </div>
            </div>
            <Icon name="arrow_forward" size={20} className="text-light-on-surface-variant" />
          </Link>
        ))}
      </section>

      <section className="rounded border border-light-outline-variant bg-light-surface-container-lowest p-4 flex flex-col gap-3" aria-label={t("almaty.home.weakTitle")}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-headline text-title-md text-light-on-surface">{t("almaty.home.weakTitle")}</h2>
          <span className="font-body text-body-sm text-light-on-surface-variant">{t("almaty.dataNote")}</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {weak.map((w) => (
            <div key={w.category} className="p-3 rounded border border-light-outline-variant bg-light-surface-container-low flex items-center justify-between gap-3">
              <div className="flex flex-col">
                <span className="font-label text-label-md text-light-on-surface">{t(`almaty.category.${w.category}`)}</span>
                <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                  {w.pct === null ? t("almaty.home.notTried") : t("almaty.home.pctCorrect", { pct: w.pct })}
                </span>
              </div>
              <Link
                to={w.category === "scooters2026" ? "/almaty/scooters/task" : `/almaty/train?category=${w.category}`}
                className="px-3 py-1.5 rounded bg-warning-container border border-warning font-label text-label-sm text-on-warning-container shrink-0"
              >
                {t("almaty.home.train")}
              </Link>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
