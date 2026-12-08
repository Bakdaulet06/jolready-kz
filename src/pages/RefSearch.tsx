import type { ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useT } from "../i18n/useT.ts";
import { reference } from "../data/index.ts";
import { refPath } from "../logic/reference.ts";
import { resultCount, searchReference, type SearchResults } from "../logic/search.ts";
import Icon from "../components/ui/Icon.tsx";
import RefHeader from "../components/ref/RefHeader.tsx";
import SignImage from "../components/ref/SignImage.tsx";

const ROW = "p-3 rounded border border-light-outline-variant bg-light-surface-container-low hover:bg-light-surface-container text-light-on-surface flex items-center justify-between gap-3 transition-colors duration-state-change";

/** Поиск по справочнику (design tpl-ref-search): the query lives in ?q=, results grouped by section. */
export default function RefSearch() {
  const { t, pick } = useT();
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const results = searchReference(reference, query);
  const total = resultCount(results);

  const rows: Record<keyof SearchResults, { id: string; main: ReactNode; side: ReactNode }[]> = {
    signs: results.signs.map((s) => ({
      id: s.id,
      main: (
        <span className="flex items-center gap-3 min-w-0">
          <SignImage sign={s} className="w-8 h-8" />
          <span className="flex flex-col min-w-0">
            <span className="font-mono text-label-sm">{s.number}</span>
            <span className="font-label text-label-md">{pick(s.name)}</span>
          </span>
        </span>
      ),
      side: null,
    })),
    rules: results.rules.map((r) => ({ id: r.id, main: pick(r.title), side: t("ref.ruleShort", { n: r.number }) })),
    fines: results.fines.map((f) => ({ id: f.id, main: pick(f.violation), side: f.mrp !== undefined ? t("money.mrp", { n: f.mrp }) : pick(f.penalty) })),
    terms: results.terms.map((x) => ({ id: x.id, main: pick(x.term), side: x.id })),
    signals: results.signals.map((x) => ({ id: x.id, main: pick(x.name), side: t(`signalKind.${x.kind}`) })),
    dtp: results.dtp.map((x) => ({ id: x.id, main: pick(x.title), side: x.rule })),
  };

  return (
    <div className="max-w-5xl w-full mx-auto px-4 md:px-8 py-8 flex flex-col gap-6">
      <RefHeader crumbs={[{ label: t("pages.refSearch") }]} title={t("pages.refSearch")} />

      <div className="relative -mt-2">
        <Icon name="search" className="text-light-on-surface-variant absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={query}
          autoFocus
          onChange={(e) => setParams(e.target.value ? { q: e.target.value } : {}, { replace: true })}
          placeholder={t("ref.searchPlaceholder")}
          aria-label={t("ref.searchLabel")}
          className="w-full pl-11 pr-4 py-3 rounded border border-warning bg-light-surface-container-lowest text-light-on-surface placeholder:text-light-on-surface-variant font-body text-body-md focus:outline-none focus:ring-2 focus:ring-warning"
        />
      </div>

      {!query.trim() ? (
        <p className="font-body text-body-sm text-light-on-surface-variant">{t("ref.searchStart")}</p>
      ) : total === 0 ? (
        <div className="p-10 rounded border border-light-outline-variant bg-light-surface-container-low flex flex-col items-center text-center gap-2">
          <Icon name="search_off" size={32} className="text-light-on-surface-variant" />
          <h2 className="font-headline text-title-lg text-light-on-surface">{t("ref.searchEmptyTitle")}</h2>
          <p className="font-body text-body-sm text-light-on-surface-variant">{t("ref.searchEmptyText")}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4" aria-live="polite">
          {(Object.keys(rows) as (keyof SearchResults)[])
            .filter((k) => rows[k].length > 0)
            .map((k) => (
              <section key={k} className="p-5 rounded border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-3">
                <h2 className="font-mono text-label-sm text-light-on-surface-variant">{t("ref.searchGroup", { label: t(`ref.results.${k}`), n: rows[k].length })}</h2>
                {rows[k].map((r) => (
                  <Link key={r.id} to={refPath(r.id)!} className={ROW}>
                    <span className="font-label text-label-md min-w-0">{r.main}</span>
                    {r.side && <span className="font-mono text-label-sm tabular-nums shrink-0">{r.side}</span>}
                  </Link>
                ))}
              </section>
            ))}
        </div>
      )}
    </div>
  );
}
