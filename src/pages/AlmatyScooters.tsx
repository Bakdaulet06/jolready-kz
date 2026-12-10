import { Link } from "react-router-dom";
import { useT } from "../i18n/useT.ts";
import { almaty as content } from "../data/index.ts";
import Icon from "../components/ui/Icon.tsx";
import SourceNote from "../components/almaty/SourceNote.tsx";

const TONE = {
  forbidden: "bg-light-error-container text-light-on-error-container",
  allowed: "bg-warning-container border border-warning text-on-warning-container",
  neutral: "bg-light-surface-container-low text-light-on-surface",
} as const;

/** «Самокаты 2026» (design tpl-almaty-scooters): rule cards from data, each with its source → the zone task. */
export default function AlmatyScooters() {
  const { t, pick } = useT();
  return (
    <div className="max-w-4xl w-full mx-auto px-4 md:px-8 py-7 flex flex-col gap-5">
      <header className="flex flex-col gap-1 pb-4 border-b border-light-outline-variant">
        <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">{t("almaty.scooters.kicker")}</span>
        <h1 className="font-headline text-headline-lg text-light-on-surface">{t("almaty.scooters.title")}</h1>
        <p className="font-body text-body-md text-light-on-surface-variant">{t("almaty.scooters.subtitle")}</p>
      </header>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-4" aria-label={t("almaty.scooters.rulesLabel")}>
        {content.scooterRules.map((r) => (
          <div key={r.id} className="rounded border border-light-outline-variant bg-light-surface-container-lowest p-5 flex flex-col justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className={`w-10 h-10 rounded flex items-center justify-center shrink-0 ${TONE[r.tone ?? "neutral"]}`}>
                <Icon name={r.icon} size={22} />
              </div>
              <div className="flex flex-col gap-1.5">
                <h2 className="font-headline text-title-md text-light-on-surface">{pick(r.title)}</h2>
                <p className="font-body text-body-md text-light-on-surface-variant">{pick(r.text)}</p>
                {r.chips && (
                  <div className="flex flex-wrap gap-1.5 font-mono text-label-sm">
                    {r.chips.map((c) => (
                      <span
                        key={c.text.ru}
                        className={`px-2 py-0.5 rounded border ${
                          c.highlight
                            ? "bg-warning-container border-warning text-on-warning-container"
                            : "bg-light-surface-container-low border-light-outline-variant text-light-on-surface"
                        }`}
                      >
                        {pick(c.text)}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <SourceNote source={r.source} className="pt-2 border-t border-light-outline-variant" />
          </div>
        ))}
      </section>

      <Link
        to="/almaty/scooters/task"
        className="w-full py-3.5 px-5 rounded bg-warning hover:opacity-95 text-on-warning font-label text-label-lg flex items-center justify-center gap-2"
      >
        <Icon name="play_arrow" size={20} />
        <span>{t("almaty.scooters.start")}</span>
      </Link>
    </div>
  );
}
