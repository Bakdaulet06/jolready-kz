import { Link, Navigate, useParams } from "react-router-dom";
import { useT } from "../i18n/useT.ts";
import { reference } from "../data/index.ts";
import { refPath } from "../logic/reference.ts";
import SampleBadge from "../components/ui/SampleBadge.tsx";
import RefHeader from "../components/ref/RefHeader.tsx";
import FineBox from "../components/ref/FineBox.tsx";
import { useRecordView } from "../components/ref/useRecordView.ts";

/** Действия при ДТП (design tpl-ref-dtp): the guides on the left, numbered steps and "Чего нельзя делать" on the right. */
export default function RefDtp() {
  const { id = "" } = useParams();
  const { t, pick } = useT();
  const { dtp } = reference;
  const guide = dtp.find((g) => g.id === id);
  useRecordView(guide?.id);
  if (!guide) return <Navigate to={dtp[0] ? refPath(dtp[0].id)! : "/ref"} replace />;

  return (
    <div className="max-w-6xl w-full mx-auto px-4 md:px-8 py-8 flex flex-col gap-6">
      <RefHeader crumbs={[{ label: t("pages.refDtp") }]} title={t("pages.refDtp")} />

      <div className="grid grid-cols-12 gap-5 items-start">
        <nav aria-label={t("ref.dtpList")} className="col-span-12 lg:col-span-4 flex flex-col gap-2">
          {dtp.map((g) => {
            const on = g.id === guide.id;
            return (
              <Link
                key={g.id}
                to={refPath(g.id)!}
                replace
                aria-current={on ? "page" : undefined}
                className={`p-3.5 rounded border text-left font-label text-label-md transition-colors duration-state-change ${
                  on
                    ? "border-warning bg-warning-container text-on-warning-container"
                    : "border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low text-light-on-surface"
                }`}
              >
                {pick(g.title)}
              </Link>
            );
          })}
        </nav>

        <article className="col-span-12 lg:col-span-8 p-6 rounded border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-5">
          <div className="pb-3 border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              {pick(guide.title)}
              <SampleBadge sample={guide.sample} />
            </h2>
            <span className="font-mono text-label-sm text-light-on-surface-variant">{guide.rule}</span>
          </div>

          <ol className="flex flex-col gap-3">
            {guide.steps.map((s, i) => (
              <li key={i} className="p-3.5 rounded border border-light-outline-variant bg-light-surface-container-low flex items-start gap-3">
                <span className="w-6 h-6 rounded bg-light-on-surface text-light-surface-container-lowest font-mono text-label-sm flex items-center justify-center shrink-0">
                  {i + 1}
                </span>
                <span className="flex flex-col gap-0.5">
                  <span className="font-body text-body-sm text-light-on-surface">{pick(s.action)}</span>
                  {s.note && <span className="font-body text-body-sm text-light-on-surface-variant">{pick(s.note)}</span>}
                </span>
              </li>
            ))}
          </ol>

          {guide.dont.length > 0 && (
            <div className="p-4 rounded border border-light-error bg-light-error-container text-light-on-error-container flex flex-col gap-1">
              <span className="font-label text-label-sm">{t("ref.dont")}</span>
              {guide.dont.map((d, i) => (
                <p key={i} className="font-body text-body-sm">
                  {pick(d)}
                </p>
              ))}
            </div>
          )}

          <FineBox fineId={guide.fineId} label={t("ref.signalFine")} variant="row" />
        </article>
      </div>
    </div>
  );
}
