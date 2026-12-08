import { Navigate, useNavigate, useParams } from "react-router-dom";
import { useT } from "../i18n/useT.ts";
import { course, reference } from "../data/index.ts";
import { practicePath } from "../logic/progress.ts";
import { refPath } from "../logic/reference.ts";
import Button from "../components/ui/Button.tsx";
import FilterPills from "../components/ui/FilterPills.tsx";
import Icon from "../components/ui/Icon.tsx";
import SampleBadge from "../components/ui/SampleBadge.tsx";
import RefHeader from "../components/ref/RefHeader.tsx";
import FineBox from "../components/ref/FineBox.tsx";
import { useRecordView } from "../components/ref/useRecordView.ts";
import type { RefSignal as Signal } from "../types.ts";

const KIND_ICON: Record<Signal["kind"], string> = {
  light: "traffic",
  arrow: "turn_right",
  gesture: "front_hand",
  pedestrianLight: "directions_walk",
};

const isFile = (image: string) => /\.(svg|png|jpe?g|webp)$/i.test(image);

/** Карточка сигнала (design tpl-ref-signal): pills for signals of the same kind, picture, driver / pedestrian, mistake, fine. */
export default function RefSignal() {
  const { id = "" } = useParams();
  const { t, pick } = useT();
  const navigate = useNavigate();
  const signal = reference.signals.find((s) => s.id === id);
  useRecordView(signal?.id);
  if (!signal) return <Navigate to="/ref" replace />;

  const siblings = reference.signals.filter((s) => s.kind === signal.kind);
  const practice = signal.practice ? practicePath(course, signal.practice) : null;
  const card = "p-5 rounded border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-3";

  return (
    <div className="max-w-5xl w-full mx-auto px-4 md:px-8 py-8 flex flex-col gap-6">
      <RefHeader
        crumbs={[{ label: t("pages.refSignal") }]}
        title={
          <>
            {pick(signal.name)}
            <SampleBadge sample={signal.sample} />
          </>
        }
      >
        {practice && (
          <Button to={practice} size="md">
            {t("ref.practice")}
          </Button>
        )}
      </RefHeader>

      {siblings.length > 1 && (
        <FilterPills
          items={siblings.map((s) => ({ id: s.id, label: pick(s.name) }))}
          active={signal.id}
          onSelect={(sid) => navigate(refPath(sid)!, { replace: true })}
          label={t(`signalKind.${signal.kind}`)}
        />
      )}

      <div className="grid grid-cols-12 gap-4 items-stretch">
        <section className="col-span-12 lg:col-span-4 p-6 rounded border border-light-outline-variant bg-light-surface-container-low flex flex-col items-center justify-center gap-3 text-center">
          {signal.image && isFile(signal.image) ? (
            <img src={`${import.meta.env.BASE_URL}signals/${signal.image}`} alt={pick(signal.name)} className="w-40 h-40 object-contain" />
          ) : (
            <span className="w-40 h-40 rounded border border-light-outline-variant bg-light-surface-container-lowest flex flex-col items-center justify-center gap-2 p-3 text-light-on-surface">
              <Icon name={KIND_ICON[signal.kind]} size={56} />
              {signal.image && <span className="font-body text-body-sm text-light-on-surface-variant">{signal.image}</span>}
            </span>
          )}
          <span className="font-mono text-label-sm text-light-on-surface-variant">{t(`signalKind.${signal.kind}`)}</span>
        </section>

        <div className={`col-span-12 lg:col-span-8 grid grid-cols-1 ${signal.pedestrian ? "sm:grid-cols-2" : ""} gap-4`}>
          <section className={card}>
            <div className="flex items-center gap-2">
              <Icon name="directions_car" className="text-light-on-surface" />
              <h2 className="font-title text-title-md text-light-on-surface">{t("ref.driver")}</h2>
            </div>
            <ul className="flex flex-col gap-2 font-body text-body-sm text-light-on-surface-variant list-disc pl-5">
              {signal.driver.map((d, i) => (
                <li key={i}>{pick(d)}</li>
              ))}
            </ul>
          </section>
          {signal.pedestrian && (
            <section className={card}>
              <div className="flex items-center gap-2">
                <Icon name="directions_walk" className="text-light-on-surface" />
                <h2 className="font-title text-title-md text-light-on-surface">{t("ref.pedestrian")}</h2>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant leading-relaxed">{pick(signal.pedestrian)}</p>
            </section>
          )}
        </div>
      </div>

      {(signal.commonMistake || signal.fineId) && (
        <div className="grid grid-cols-12 gap-4">
          {signal.commonMistake && (
            <section className={`col-span-12 ${signal.fineId ? "lg:col-span-7" : ""} p-5 rounded border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-1.5`}>
              <span className="font-label text-label-sm text-light-on-surface">{t("ref.commonMistake")}</span>
              <p className="font-body text-body-sm text-light-on-surface-variant">{pick(signal.commonMistake)}</p>
            </section>
          )}
          <FineBox
            fineId={signal.fineId}
            label={t("ref.signalFine")}
            variant="row"
            className={`col-span-12 ${signal.commonMistake ? "lg:col-span-5" : ""}`}
          />
        </div>
      )}
    </div>
  );
}
