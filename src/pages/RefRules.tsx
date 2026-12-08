import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { useT } from "../i18n/useT.ts";
import { course, fineById, reference } from "../data/index.ts";
import { practicePath } from "../logic/progress.ts";
import { refPath, ruleSection, uniqueInOrder } from "../logic/reference.ts";
import Button from "../components/ui/Button.tsx";
import Collapsible from "../components/ui/Collapsible.tsx";
import FilterPills from "../components/ui/FilterPills.tsx";
import SampleBadge from "../components/ui/SampleBadge.tsx";
import RefHeader from "../components/ref/RefHeader.tsx";
import SignImage from "../components/ref/SignImage.tsx";
import { useRecordView } from "../components/ref/useRecordView.ts";

const LINK_TILE = "p-3 rounded border flex items-center gap-2.5 transition-colors duration-state-change";

/** Правила (design tpl-ref-rules): topic pills, the list of rules on the left, the chosen rule on the right. */
export default function RefRules() {
  const { id } = useParams();
  const { t, pick } = useT();
  const navigate = useNavigate();
  const { rules } = reference;
  const rule = id ? rules.find((r) => r.id === id) : rules[0];
  useRecordView(id && rule ? rule.id : undefined);
  if (!rule) return <Navigate to={rules.length ? "/ref/rules" : "/ref"} replace />;

  const topics = uniqueInOrder(rules.map((r) => r.topic));
  const list = rules.filter((r) => r.topic === rule.topic);
  const practice = rule.practice ? practicePath(course, rule.practice) : null;
  const fine = fineById(rule.fineId);
  const ruleTerms = rule.terms.map((x) => reference.terms.find((term) => term.id === x)).filter((x) => x !== undefined);
  const ruleSigns = rule.signs.map((x) => reference.signs.find((s) => s.id === x)).filter((x) => x !== undefined);

  return (
    <div className="max-w-6xl w-full mx-auto px-4 md:px-8 py-8 flex flex-col gap-6">
      <RefHeader crumbs={[{ label: t("pages.refRules") }]} title={t("pages.refRules")}>
        <FilterPills
          size="sm"
          items={topics.map((x) => ({ id: x, label: t(`refTopic.${x}`) }))}
          active={rule.topic}
          onSelect={(topic) => navigate(refPath(rules.find((r) => r.topic === topic)!.id)!, { replace: true })}
          label={t("pages.refRules")}
        />
      </RefHeader>

      <div className="grid grid-cols-12 gap-5 items-start">
        <nav aria-label={t("ref.rulesList")} className="col-span-12 lg:col-span-4 flex flex-col gap-2">
          {list.map((r) => {
            const on = r.id === rule.id;
            return (
              <Link
                key={r.id}
                to={refPath(r.id)!}
                replace
                aria-current={on ? "page" : undefined}
                className={`p-3.5 rounded border text-left flex items-center justify-between gap-2 transition-colors duration-state-change ${
                  on
                    ? "border-warning bg-warning-container text-on-warning-container"
                    : "border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low text-light-on-surface"
                }`}
              >
                <span className={`font-mono text-label-sm shrink-0 ${on ? "" : "text-light-on-surface-variant"}`}>{t("ref.ruleShort", { n: r.number })}</span>
                <span className="font-label text-label-sm flex-1">{pick(r.title)}</span>
              </Link>
            );
          })}
        </nav>

        <article className="col-span-12 lg:col-span-8 p-6 rounded border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-5">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-light-outline-variant">
            <div className="flex flex-col gap-1">
              <span className="font-mono text-label-sm text-light-on-surface-variant">
                {t("ref.ruleHeader", { n: rule.number, s: ruleSection(rule.number) })}
                <SampleBadge sample={rule.sample} />
              </span>
              <h2 className="font-headline text-headline-md text-light-on-surface">{pick(rule.title)}</h2>
            </div>
            {practice && (
              <Button to={practice} size="md" className="shrink-0">
                {t("ref.practice")}
              </Button>
            )}
          </div>

          <div className="p-4 rounded border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface">{t("ref.plain")}</span>
            <p className="font-headline text-title-md text-light-on-surface leading-snug">{pick(rule.plain)}</p>
          </div>

          {/* key: a new rule starts with the official text closed. */}
          <Collapsible key={rule.id} title={t("ref.official")}>
            {pick(rule.official)}
          </Collapsible>

          {rule.mistakes.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <span className="font-label text-label-sm text-light-on-surface">{t("ref.mistakes")}</span>
              {rule.mistakes.map((m, i) => (
                <p key={i} className="font-body text-body-sm text-light-on-surface-variant">
                  {pick(m)}
                </p>
              ))}
            </div>
          )}

          {(ruleSigns.length > 0 || ruleTerms.length > 0 || fine) && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-light-outline-variant">
              {ruleSigns.map((s) => (
                <Link key={s.id} to={refPath(s.id)!} className={`${LINK_TILE} border-light-outline-variant bg-light-surface-container-low hover:bg-light-surface-container text-light-on-surface`}>
                  <SignImage sign={s} className="w-7 h-7" />
                  <span className="font-mono text-label-sm">{t("ref.sign", { n: s.number })}</span>
                </Link>
              ))}
              {ruleTerms.map((x) => (
                <Link key={x.id} to={refPath(x.id)!} className={`${LINK_TILE} justify-between border-light-outline-variant bg-light-surface-container-low hover:bg-light-surface-container text-light-on-surface`}>
                  <span className="font-label text-label-sm">{t("ref.term")}</span>
                  <span className="font-body text-body-sm underline underline-offset-4 text-right">{pick(x.term)}</span>
                </Link>
              ))}
              {fine && (
                <Link to={refPath(fine.id)!} className={`${LINK_TILE} justify-between border-light-error bg-light-error-container text-light-on-error-container hover:underline underline-offset-4`}>
                  <span className="font-mono text-label-sm">{fine.article}</span>
                  <span className="font-mono text-label-sm tabular-nums shrink-0">{fine.mrp !== undefined ? t("money.mrp", { n: fine.mrp }) : pick(fine.penalty)}</span>
                </Link>
              )}
            </div>
          )}
        </article>
      </div>
    </div>
  );
}
