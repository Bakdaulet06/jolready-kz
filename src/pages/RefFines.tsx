import { useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { useT } from "../i18n/useT.ts";
import { reference } from "../data/index.ts";
import { formatKzt } from "../logic/money.ts";
import { refPath, uniqueInOrder } from "../logic/reference.ts";
import Arrow from "../components/ui/Arrow.tsx";
import FilterPills from "../components/ui/FilterPills.tsx";
import SampleBadge from "../components/ui/SampleBadge.tsx";
import RefHeader from "../components/ref/RefHeader.tsx";
import { useRecordView } from "../components/ref/useRecordView.ts";

/** Штрафы (design tpl-ref-fines): topic pills, the table on the left, the chosen fine on the right. Tenge always from MRP_KZT. */
export default function RefFines() {
  const { id } = useParams();
  const { t, pick } = useT();
  const navigate = useNavigate();
  const { fines, rules } = reference;
  const [topic, setTopic] = useState("all");
  const fine = id ? fines.find((f) => f.id === id) : undefined;
  useRecordView(fine?.id);
  if (id && !fine) return <Navigate to="/ref/fines" replace />;

  const shown = fines.filter((f) => topic === "all" || f.topic === topic);
  const selected = fine ?? shown[0];
  const tabs = [{ id: "all", label: t("ref.all") }, ...uniqueInOrder(fines.map((f) => f.topic)).map((x) => ({ id: x, label: t(`refTopic.${x}`) }))];
  const rule = selected && rules.find((r) => r.id === selected.relatedRule);

  return (
    <div className="max-w-6xl w-full mx-auto px-4 md:px-8 py-8 flex flex-col gap-6">
      <RefHeader crumbs={[{ label: t("ref.finesCrumb", { kzt: formatKzt(1) }) }]} title={t("pages.refFines")}>
        <FilterPills size="sm" items={tabs} active={topic} onSelect={setTopic} label={t("pages.refFines")} />
      </RefHeader>

      <div className="grid grid-cols-12 gap-5 items-start">
        <section aria-label={t("ref.finesTable")} className="col-span-12 lg:col-span-7 rounded border border-light-outline-variant bg-light-surface-container-lowest overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant bg-light-surface-container-low font-label text-label-sm text-light-on-surface-variant">
                <th className="py-3 px-4">{t("ref.violation")}</th>
                <th className="py-3 px-4">{t("ref.mrp")}</th>
                <th className="py-3 px-4">{t("ref.kzt")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant font-body text-body-sm">
              {shown.map((f) => {
                const on = f.id === selected?.id;
                return (
                  <tr
                    key={f.id}
                    onClick={() => navigate(refPath(f.id)!, { replace: true })}
                    className={`cursor-pointer ${on ? "bg-warning-container text-on-warning-container" : "text-light-on-surface hover:bg-light-surface-container-low"}`}
                  >
                    <td className={`py-3.5 px-4 ${on ? "font-label" : ""}`}>
                      <Link to={refPath(f.id)!} replace aria-current={on ? "true" : undefined} onClick={(e) => e.stopPropagation()}>
                        {pick(f.violation)}
                      </Link>
                    </td>
                    {f.mrp !== undefined ? (
                      <>
                        <td className="py-3.5 px-4 font-mono tabular-nums">{f.mrp}</td>
                        <td className="py-3.5 px-4 font-mono tabular-nums whitespace-nowrap">{formatKzt(f.mrp)}</td>
                      </>
                    ) : (
                      <td colSpan={2} className="py-3.5 px-4 font-mono">
                        {pick(f.penalty)}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>

        {selected && (
          <article className="col-span-12 lg:col-span-5 p-6 rounded border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-4">
            <div className="flex flex-col gap-1 pb-3 border-b border-light-outline-variant">
              <span className="font-mono text-label-sm text-light-on-surface-variant">
                {t("ref.article", { article: selected.article })}
                <SampleBadge sample={selected.sample} />
              </span>
              <h2 className="font-headline text-title-lg text-light-on-surface">{pick(selected.violation)}</h2>
            </div>

            <div className="p-4 rounded border border-light-error bg-light-error-container text-light-on-error-container flex flex-wrap items-baseline justify-between gap-2">
              {selected.mrp !== undefined ? (
                <>
                  <span className="font-mono text-headline-md tabular-nums">{t("money.mrp", { n: selected.mrp })}</span>
                  <span className="font-mono text-title-lg tabular-nums">{formatKzt(selected.mrp)}</span>
                </>
              ) : (
                <span className="font-mono text-title-lg">{pick(selected.penalty)}</span>
              )}
            </div>

            {selected.repeat && (
              <div className="p-3.5 rounded border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface">{t("ref.repeat")}</span>
                {selected.repeat.mrp !== undefined && (
                  <span className="font-mono text-title-md text-light-on-surface tabular-nums">
                    {t("money.mrpKzt", { n: selected.repeat.mrp, kzt: formatKzt(selected.repeat.mrp) })}
                  </span>
                )}
                {selected.repeat.text && <span className="font-body text-body-sm text-light-on-surface-variant">{pick(selected.repeat.text)}</span>}
              </div>
            )}

            {selected.otherConsequences && (
              <div className="p-3.5 rounded border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface">{t("ref.otherConsequences")}</span>
                <p className="font-body text-body-sm text-light-on-surface-variant">{pick(selected.otherConsequences)}</p>
              </div>
            )}

            <div className="pt-2 border-t border-light-outline-variant flex items-center justify-between gap-3">
              <span className="font-label text-label-sm text-light-on-surface-variant">{t("ref.relatedRule")}</span>
              {rule ? (
                <Link to={refPath(rule.id)!} className="font-mono text-label-sm text-light-on-surface underline underline-offset-4">
                  {t("ref.rulePoint", { n: rule.number })}
                  <Arrow />
                </Link>
              ) : (
                <span className="font-mono text-label-sm text-light-on-surface">{selected.relatedRule}</span>
              )}
            </div>
          </article>
        )}
      </div>
    </div>
  );
}
