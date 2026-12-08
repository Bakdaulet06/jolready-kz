import { Link, Navigate, useParams } from "react-router-dom";
import { useT } from "../i18n/useT.ts";
import { course, reference } from "../data/index.ts";
import { practicePath } from "../logic/progress.ts";
import { prevNext, refPath } from "../logic/reference.ts";
import Arrow from "../components/ui/Arrow.tsx";
import Button from "../components/ui/Button.tsx";
import SampleBadge from "../components/ui/SampleBadge.tsx";
import RefHeader from "../components/ref/RefHeader.tsx";
import FineBox from "../components/ref/FineBox.tsx";
import SignImage from "../components/ref/SignImage.tsx";
import { useRecordView } from "../components/ref/useRecordView.ts";

const CARD = "rounded border border-light-outline-variant bg-light-surface-container-lowest";

/** Карточка знака (design tpl-ref-sign): meaning, how to apply, the fine and its rule, look-alikes, prev / next. */
export default function RefSign() {
  const { id = "" } = useParams();
  const { t, pick } = useT();
  const { signs } = reference;
  const sign = signs.find((s) => s.id === id);
  useRecordView(sign?.id);
  if (!sign) return <Navigate to="/ref/signs" replace />;

  const practice = sign.practice ? practicePath(course, sign.practice) : null;
  const look = sign.confuseWith.map((x) => signs.find((s) => s.id === x)).filter((s) => s !== undefined);
  const { prev, next } = prevNext(signs, sign.id);
  const hasFine = !!sign.fineId;
  const ruleLink = sign.relatedRule ? refPath(sign.relatedRule) : null;

  return (
    <div className="max-w-5xl w-full mx-auto px-4 md:px-8 py-8 flex flex-col gap-6">
      <RefHeader crumbs={[{ label: t("pages.refSigns"), to: "/ref/signs" }, { label: sign.id, mono: true }]}>
        {practice && (
          <Button to={practice} size="md">
            {t("ref.practice")}
          </Button>
        )}
      </RefHeader>

      <section className={`p-6 ${CARD} flex flex-col sm:flex-row items-center gap-6`}>
        <div className="w-28 h-28 rounded border border-light-outline-variant bg-light-surface-container-low flex items-center justify-center shrink-0">
          <SignImage sign={sign} className="w-20 h-20" />
        </div>
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded border border-light-outline-variant bg-light-surface-container-low font-mono text-label-sm text-light-on-surface">
              {sign.number}
            </span>
            <span className="font-label text-label-sm text-light-on-surface-variant">{t(`signGroupFull.${sign.group}`)}</span>
            <SampleBadge sample={sign.sample} />
          </div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">{pick(sign.name)}</h1>
          <p className="font-body text-body-md text-light-on-surface-variant">{pick(sign.meaning)}</p>
        </div>
      </section>

      <div className="grid grid-cols-12 gap-4 items-stretch">
        <section className={`col-span-12 ${hasFine ? "lg:col-span-7" : ""} p-5 ${CARD} flex flex-col gap-3`}>
          <h2 className="font-title text-title-md text-light-on-surface">{t("ref.howTo")}</h2>
          <ul className="flex flex-col gap-2 font-body text-body-sm text-light-on-surface-variant list-disc pl-5">
            {sign.howTo.map((h, i) => (
              <li key={i}>{pick(h)}</li>
            ))}
          </ul>
          {sign.exceptions && (
            <div className="mt-auto p-3.5 rounded border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">{t("ref.exceptions")}</span>
              <p className="font-body text-body-sm text-light-on-surface-variant">{pick(sign.exceptions)}</p>
            </div>
          )}
          {/* Without a fine the related rule sits here instead of in the red block. */}
          {!hasFine && (
            <div className="pt-3 border-t border-light-outline-variant flex items-center justify-between gap-3">
              <span className="font-label text-label-sm text-light-on-surface-variant">{t("ref.relatedRule")}</span>
              {ruleLink ? (
                <Link to={ruleLink} className="font-mono text-label-sm text-light-on-surface underline underline-offset-4">
                  {sign.rule}
                  <Arrow />
                </Link>
              ) : (
                <span className="font-mono text-label-sm text-light-on-surface">{sign.rule}</span>
              )}
            </div>
          )}
        </section>

        {hasFine && (
          <FineBox
            fineId={sign.fineId}
            label={t("ref.ifBroken")}
            rule={{ id: sign.relatedRule, text: sign.rule }}
            className="col-span-12 lg:col-span-5"
          />
        )}
      </div>

      {look.length > 0 && (
        <section className={`p-5 ${CARD} flex flex-col gap-3`}>
          <h2 className="font-title text-title-md text-light-on-surface">{t("ref.confuse")}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {look.map((s) => (
              <Link
                key={s.id}
                to={refPath(s.id)!}
                className="p-3 rounded border border-light-outline-variant bg-light-surface-container-low hover:bg-light-surface-container flex items-center gap-3 transition-colors duration-state-change"
              >
                <SignImage sign={s} className="w-9 h-9" />
                <span className="flex flex-col min-w-0">
                  <span className="font-mono text-label-sm text-light-on-surface">{s.number}</span>
                  <span className="font-body text-body-sm text-light-on-surface-variant">{pick(s.name)}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <footer className="flex items-center justify-between gap-3 pt-2">
        {prev ? (
          <Button variant="secondary" size="md" to={refPath(prev.id)!}>
            {t("ref.prev")}
          </Button>
        ) : (
          <span />
        )}
        {next && (
          <Button variant="secondary" size="md" to={refPath(next.id)!}>
            {t("ref.next")}
          </Button>
        )}
      </footer>
    </div>
  );
}
