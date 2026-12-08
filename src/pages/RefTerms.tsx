import { Link, Navigate, useParams } from "react-router-dom";
import { useT } from "../i18n/useT.ts";
import { reference } from "../data/index.ts";
import { byLetter, refPath } from "../logic/reference.ts";
import Collapsible from "../components/ui/Collapsible.tsx";
import SampleBadge from "../components/ui/SampleBadge.tsx";
import RefHeader from "../components/ref/RefHeader.tsx";
import RefLinkChip from "../components/ref/RefLinkChip.tsx";
import { useRecordView } from "../components/ref/useRecordView.ts";

/** Термины (design tpl-ref-terms): alphabetical list with letter dividers, the chosen term on the right. */
export default function RefTerms() {
  const { id } = useParams();
  const { t, pick, lang } = useT();
  const { terms, signs, rules } = reference;
  const locale = lang === "kz" ? "kk" : "ru";
  const groups = byLetter(terms, (x) => pick(x.term), locale);
  const term = id ? terms.find((x) => x.id === id) : groups[0]?.items[0];
  useRecordView(id && term ? term.id : undefined);
  if (!term) return <Navigate to={terms.length ? "/ref/terms" : "/ref"} replace />;

  const termSigns = term.signs.map((x) => signs.find((s) => s.id === x)).filter((x) => x !== undefined);
  const termRules = term.rules.map((x) => rules.find((r) => r.id === x)).filter((x) => x !== undefined);

  return (
    <div className="max-w-6xl w-full mx-auto px-4 md:px-8 py-8 flex flex-col gap-6">
      <RefHeader crumbs={[{ label: t("pages.refTerms") }]} title={t("pages.refTerms")} />

      <div className="grid grid-cols-12 gap-5 items-start">
        <nav aria-label={t("ref.termsList")} className="col-span-12 lg:col-span-4 flex flex-col gap-3">
          {groups.map((g) => (
            <div key={g.letter} className="flex flex-col gap-1.5">
              <span className="px-2 font-mono text-label-sm text-light-on-surface-variant">{g.letter}</span>
              {g.items.map((x) => {
                const on = x.id === term.id;
                return (
                  <Link
                    key={x.id}
                    to={refPath(x.id)!}
                    replace
                    aria-current={on ? "page" : undefined}
                    className={`p-3 rounded border text-left font-label text-label-md transition-colors duration-state-change ${
                      on
                        ? "border-warning bg-warning-container text-on-warning-container"
                        : "border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low text-light-on-surface"
                    }`}
                  >
                    {pick(x.term)}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <article className="col-span-12 lg:col-span-8 p-6 rounded border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-5">
          <div className="pb-3 border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              {pick(term.term)}
              <SampleBadge sample={term.sample} />
            </h2>
            <span className="font-mono text-label-sm text-light-on-surface-variant">{term.id}</span>
          </div>

          <div className="p-4 rounded border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface">{t("ref.plain")}</span>
            <p className="font-headline text-title-md text-light-on-surface">{pick(term.plain)}</p>
          </div>

          <Collapsible key={term.id} title={t("ref.termOfficial")}>
            {pick(term.official)}
          </Collapsible>

          <div className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface">{t("ref.example")}</span>
            <p className="font-body text-body-sm text-light-on-surface-variant">{pick(term.example)}</p>
          </div>

          {(termSigns.length > 0 || termRules.length > 0) && (
            <div className="pt-3 border-t border-light-outline-variant flex flex-wrap gap-3">
              {termSigns.map((s) => (
                <RefLinkChip key={s.id} id={s.id}>
                  {t("ref.sign", { n: s.number })}
                </RefLinkChip>
              ))}
              {termRules.map((r) => (
                <RefLinkChip key={r.id} id={r.id}>
                  {t("ref.rulePoint", { n: r.number })}
                </RefLinkChip>
              ))}
            </div>
          )}
        </article>
      </div>
    </div>
  );
}
