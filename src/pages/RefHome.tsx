import { useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useProgress } from "../ProgressContext.ts";
import { useT } from "../i18n/useT.ts";
import { course, fineById, reference } from "../data/index.ts";
import { formatKzt } from "../logic/money.ts";
import { practicePath } from "../logic/progress.ts";
import { confusePair, refPath, ruleOfDay, signsStudied, uniqueInOrder } from "../logic/reference.ts";
import { loadRecent } from "../logic/storage.ts";
import Button from "../components/ui/Button.tsx";
import Icon from "../components/ui/Icon.tsx";
import SearchInput from "../components/ui/SearchInput.tsx";
import SignImage from "../components/ref/SignImage.tsx";
import { useFineText } from "../components/ui/FineText.tsx";

const TILE = "rounded border border-light-outline-variant bg-light-surface-container-lowest";
const CHIP = "px-2 py-0.5 rounded border border-light-outline-variant bg-light-surface-container-low font-mono text-label-sm text-light-on-surface";

/** Справочник (design tpl-ref): sections as tiles, rule of the day, look-alike signs, recently opened. */
export default function RefHome() {
  const { t, plural, pick } = useT();
  const { steps } = useProgress();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const { signs, rules, fines, signals, terms, dtp } = reference;

  const groups = uniqueInOrder(signs.map((s) => s.group));
  const studied = signsStudied(signs, steps);
  const sampleFine = fines.find((f) => f.mrp !== undefined);
  const dayRule = ruleOfDay(rules, new Date());
  const dayPractice = dayRule?.practice ? practicePath(course, dayRule.practice) : null;
  const pair = confusePair(signs);

  const search = (e: FormEvent) => {
    e.preventDefault();
    navigate(`/ref/search?q=${encodeURIComponent(query.trim())}`);
  };

  return (
    <div className="max-w-5xl w-full mx-auto px-4 md:px-8 py-8 flex flex-col gap-6">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-light-outline-variant">
        <div className="flex flex-col gap-0.5">
          <h1 className="font-headline text-headline-lg text-light-on-surface">{t("pages.ref")}</h1>
          <p className="font-body text-body-md text-light-on-surface-variant">{t("ref.subtitle", { kzt: formatKzt(1) })}</p>
        </div>
        <form onSubmit={search} role="search" className="w-full sm:w-80">
          <SearchInput value={query} onChange={setQuery} placeholder={t("ref.searchPlaceholder")} label={t("ref.searchLabel")} />
        </form>
      </header>

      <div className="grid grid-cols-12 gap-4 items-stretch">
        {/* Signs */}
        <article className={`col-span-12 lg:col-span-6 p-6 ${TILE} flex flex-col justify-between gap-5`}>
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-1.5">
              <span className={`${CHIP} px-2.5 text-light-on-surface-variant self-start`}>
                {plural("ref.signsCount", signs.length)} · {plural("ref.groupsCount", groups.length)}
              </span>
              <h2 className="font-headline text-headline-md text-light-on-surface">{t("pages.refSigns")}</h2>
              <p className="font-body text-body-md text-light-on-surface-variant">{t("ref.signsText")}</p>
            </div>
            <span className="w-10 h-10 rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface flex items-center justify-center shrink-0">
              <Icon name="signpost" size={22} />
            </span>
          </div>
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-4 gap-2.5">
              {signs.slice(0, 4).map((s) => (
                <Link
                  key={s.id}
                  to={refPath(s.id)!}
                  aria-label={`${s.number} ${pick(s.name)}`}
                  className="p-3 rounded border border-light-outline-variant bg-light-surface-container-low hover:bg-light-surface-container flex flex-col items-center gap-1.5 transition-colors duration-state-change"
                >
                  <SignImage sign={s} className="w-9 h-9" />
                  <span className="font-mono text-label-sm text-light-on-surface">{s.number}</span>
                </Link>
              ))}
            </div>
            <div className="flex items-center justify-between gap-3 pt-2 border-t border-light-outline-variant">
              <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
                {t("ref.studied", { n: studied, total: signs.length })}
              </span>
              <Button to="/ref/signs" size="md">
                {t("ref.openSigns")}
              </Button>
            </div>
          </div>
        </article>

        <div className="col-span-12 lg:col-span-6 grid grid-cols-12 gap-4">
          {/* Rules */}
          <Link to="/ref/rules" className={`col-span-12 sm:col-span-6 p-5 ${TILE} hover:bg-light-surface-container-low flex flex-col justify-between gap-4 transition-colors duration-state-change`}>
            <div className="flex items-center justify-between">
              <span className="font-mono text-label-sm text-light-on-surface-variant">{plural("ref.rulesCount", rules.length)}</span>
              <Icon name="menu_book" className="text-light-on-surface-variant" />
            </div>
            <div className="flex flex-col gap-1">
              <h2 className="font-title text-title-lg text-light-on-surface">{t("pages.refRules")}</h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">{t("ref.rulesText")}</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {rules.slice(0, 3).map((r) => (
                <span key={r.id} className={CHIP}>
                  {r.number}
                </span>
              ))}
            </div>
          </Link>

          {/* Fines */}
          <Link to="/ref/fines" className={`col-span-12 sm:col-span-6 p-5 ${TILE} hover:bg-light-surface-container-low flex flex-col justify-between gap-4 transition-colors duration-state-change`}>
            <div className="flex items-center justify-between">
              <span className="font-mono text-label-sm text-light-on-surface-variant">{plural("ref.finesCount", fines.length)}</span>
              <Icon name="payments" className="text-light-on-surface-variant" />
            </div>
            <div className="flex flex-col gap-1">
              <h2 className="font-title text-title-lg text-light-on-surface">{t("pages.refFines")}</h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">{t("ref.finesText")}</p>
            </div>
            {sampleFine?.mrp !== undefined && (
              <span className="px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-low font-mono text-label-sm text-light-on-surface flex items-center justify-between gap-3">
                <span className="min-w-0">{sampleFine.article}</span>
                <span className="tabular-nums shrink-0">{formatKzt(sampleFine.mrp)}</span>
              </span>
            )}
          </Link>

          {/* Rule of the day */}
          {dayRule && (
            <article className="col-span-12 p-5 rounded border border-light-outline-variant bg-light-surface-container-low flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded border border-light-outline-variant bg-light-surface-container-lowest font-mono text-label-sm text-light-on-surface">
                    {t("ref.ruleShort", { n: dayRule.number })}
                  </span>
                  <span className="font-label text-label-sm text-light-on-surface-variant">{t("ref.ruleOfDay")}</span>
                </div>
                <Link to={refPath(dayRule.id)!} className="font-title text-title-md text-light-on-surface hover:underline underline-offset-4">
                  {pick(dayRule.title)}
                </Link>
                <p className="font-body text-body-sm text-light-on-surface-variant">{pick(dayRule.plain)}</p>
              </div>
              {dayPractice && (
                <Button to={dayPractice} size="md" className="shrink-0 self-start sm:self-center">
                  {t("ref.toSituation")}
                </Button>
              )}
            </article>
          )}
        </div>
      </div>

      <div className="grid grid-cols-12 gap-4 items-stretch">
        {/* Look-alike signs */}
        {pair && (
          <section className={`col-span-12 lg:col-span-5 p-5 ${TILE} flex flex-col justify-between gap-4`}>
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-title text-title-md text-light-on-surface">{t("ref.confuse")}</h3>
              <span className="font-mono text-label-sm text-light-on-surface-variant">{t("ref.vs", { a: pair[0].number, b: pair[1].number })}</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {pair.map((s) => (
                <Link
                  key={s.id}
                  to={refPath(s.id)!}
                  className="p-3 rounded border border-light-outline-variant bg-light-surface-container-low hover:bg-light-surface-container text-light-on-surface flex items-center gap-2.5 transition-colors duration-state-change"
                >
                  <SignImage sign={s} className="w-8 h-8" />
                  <span className="flex flex-col min-w-0">
                    <span className="font-mono text-label-sm text-light-on-surface-variant">{s.number}</span>
                    <span className="font-label text-label-sm">{pick(s.name)}</span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        <Recent />

        {/* Other sections */}
        <section className={`col-span-12 lg:col-span-3 p-5 ${TILE} flex flex-col gap-3`}>
          <h3 className="font-title text-title-md text-light-on-surface">{t("ref.other")}</h3>
          <div className="grid grid-cols-2 gap-2">
            <OtherSection label={t("ref.markingsSoon")} />
            <OtherSection label={t("ref.signals")} to={signals[0] && refPath(signals[0].id)} />
            <OtherSection label={t("ref.terms")} to={terms.length ? "/ref/terms" : null} />
            <OtherSection label={t("ref.dtp")} to={dtp[0] && refPath(dtp[0].id)} />
          </div>
        </section>
      </div>
    </div>
  );
}

function OtherSection({ label, to }: { label: string; to?: string | null }) {
  const cls = "p-2.5 rounded border border-light-outline-variant bg-light-surface-container-low font-label text-label-sm text-light-on-surface-variant text-center";
  if (!to) return <div className={cls}>{label}</div>;
  return (
    <Link to={to} className={`${cls} hover:bg-light-surface-container hover:text-light-on-surface transition-colors duration-state-change`}>
      {label}
    </Link>
  );
}

/** "Недавно открытые": the last reference cards the learner opened. */
function Recent() {
  const { t, pick } = useT();
  const fineText = useFineText();
  const [ids] = useState(loadRecent);
  const { signs, rules, terms, signals, dtp } = reference;

  const rows = ids
    .map((id): { id: string; icon: ReactNode; label: string; side: string } | null => {
      const sign = signs.find((s) => s.id === id);
      if (sign) return { id, icon: <SignImage sign={sign} className="w-6 h-6" />, label: `${sign.number} ${pick(sign.name)}`, side: t("ref.kind.sign") };
      const fine = fineById(id);
      if (fine) return { id, icon: <Icon name="payments" size={18} className="text-light-on-surface-variant" />, label: pick(fine.violation), side: fine.mrp !== undefined ? t("money.mrp", { n: fine.mrp }) : (fineText(fine.id) ?? "") };
      const rule = rules.find((r) => r.id === id);
      if (rule) return { id, icon: <Icon name="menu_book" size={18} className="text-light-on-surface-variant" />, label: pick(rule.title), side: t("ref.ruleShort", { n: rule.number }) };
      const term = terms.find((x) => x.id === id);
      if (term) return { id, icon: <Icon name="dictionary" size={18} className="text-light-on-surface-variant" />, label: pick(term.term), side: t("ref.kind.term") };
      const signal = signals.find((x) => x.id === id);
      if (signal) return { id, icon: <Icon name="traffic" size={18} className="text-light-on-surface-variant" />, label: pick(signal.name), side: t("ref.kind.signal") };
      const guide = dtp.find((x) => x.id === id);
      if (guide) return { id, icon: <Icon name="car_crash" size={18} className="text-light-on-surface-variant" />, label: pick(guide.title), side: t("ref.kind.dtp") };
      return null;
    })
    .filter((x) => x !== null)
    .slice(0, 3);

  return (
    <section className={`col-span-12 lg:col-span-4 p-5 ${TILE} flex flex-col gap-3`}>
      <h3 className="font-title text-title-md text-light-on-surface">{t("ref.recent")}</h3>
      {rows.length === 0 ? (
        <p className="font-body text-body-sm text-light-on-surface-variant">{t("ref.recentEmpty")}</p>
      ) : (
        <div className="flex flex-col gap-2">
          {rows.map((r) => (
            <Link
              key={r.id}
              to={refPath(r.id)!}
              className="p-3 rounded border border-light-outline-variant bg-light-surface-container-low hover:bg-light-surface-container flex items-center justify-between gap-2 transition-colors duration-state-change"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                {r.icon}
                <span className="font-label text-label-sm text-light-on-surface truncate">{r.label}</span>
              </span>
              <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums shrink-0">{r.side}</span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
