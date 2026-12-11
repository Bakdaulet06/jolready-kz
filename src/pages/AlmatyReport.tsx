import { useMemo, useRef, useState, type ChangeEvent } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { useT } from "../i18n/useT.ts";
import { aggregate, mergeRecords, parseExport, participantRow, reportCsv, type ImportError, type ImportedRecord } from "../logic/report.ts";
import { formatSeconds } from "../logic/trainer.ts";
import { download } from "../components/almaty/download.ts";
import Icon from "../components/ui/Icon.tsx";

const CARD = "rounded border border-light-outline-variant bg-light-surface-container-lowest p-5 flex flex-col gap-3";
const KICKER = "font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider";
const TOOL =
  "px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low font-label text-label-sm text-light-on-surface flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed";

/** Team-only aggregate report: import testers' JSON exports → pre vs post for the final report. Open with ?team=1. */
export default function AlmatyReport() {
  const { t } = useT();
  const [params] = useSearchParams();
  const [records, setRecords] = useState<ImportedRecord[]>([]);
  const [problems, setProblems] = useState<{ name: string; error: ImportError }[]>([]);
  const input = useRef<HTMLInputElement>(null);

  const rows = useMemo(() => records.map(participantRow).sort((a, b) => a.profile.ts - b.profile.ts), [records]);
  const agg = useMemo(() => aggregate(rows), [rows]);

  const onFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])];
    e.target.value = "";
    const added: ImportedRecord[] = [];
    const bad: { name: string; error: ImportError }[] = [];
    for (const f of files) {
      const r = parseExport(await f.text());
      if (r.ok) added.push(r.record);
      else bad.push({ name: f.name, error: r.error });
    }
    setRecords((old) => mergeRecords(old, added));
    setProblems(bad);
  };
  const exportCsv = () => download(`jolready-almaty-report-${new Date().toISOString().slice(0, 10)}.csv`, reportCsv(rows), "text/csv;charset=utf-8");

  if (params.get("team") !== "1") return <Navigate to="/almaty" replace />;

  const pct = (v: number | null) => (v === null ? "—" : `${String(v).replace(".", ",")}%`);
  const sec = (ms: number | null) => (ms === null ? "—" : t("almaty.results.sec", { s: formatSeconds(ms) }));
  const delta = agg.scorePre !== null && agg.scorePost !== null ? Math.round((agg.scorePost - agg.scorePre) * 10) / 10 : null;

  return (
    <div className="max-w-6xl w-full mx-auto px-4 md:px-8 py-7 flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-light-outline-variant">
        <div className="flex flex-col gap-0.5">
          <span className={KICKER}>{t("almaty.report.kicker")}</span>
          <h1 className="font-headline text-headline-lg text-light-on-surface">{t("almaty.report.title")}</h1>
          <span className="font-body text-body-sm text-light-on-surface-variant">{t("almaty.report.subtitle")}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input ref={input} type="file" accept=".json,application/json" multiple className="hidden" onChange={onFiles} />
          <button type="button" className={`${TOOL} !bg-warning !text-on-warning !border-warning`} onClick={() => input.current?.click()}>
            <Icon name="upload_file" size={16} />
            <span>{t("almaty.report.import")}</span>
          </button>
          <button type="button" className={TOOL} onClick={exportCsv} disabled={rows.length === 0}>
            <Icon name="download" size={16} />
            <span>{t("almaty.report.exportCsv")}</span>
          </button>
          <button
            type="button"
            className={TOOL}
            onClick={() => {
              setRecords([]);
              setProblems([]);
            }}
            disabled={rows.length === 0}
          >
            <Icon name="delete" size={16} />
            <span>{t("almaty.report.clear")}</span>
          </button>
        </div>
      </header>

      {problems.length > 0 && (
        <ul className="rounded border border-warning bg-warning-container p-3 flex flex-col gap-1 font-body text-body-sm text-on-warning-container">
          {problems.map((p) => (
            <li key={p.name}>
              <span className="font-mono">{p.name}</span> — {t(`almaty.report.error.${p.error}`)}
            </li>
          ))}
        </ul>
      )}

      {rows.length === 0 ? (
        <section className={`${CARD} items-center text-center py-10`}>
          <Icon name="folder_open" size={36} className="text-light-on-surface-variant" />
          <h2 className="font-headline text-title-md text-light-on-surface">{t("almaty.report.empty")}</h2>
          <p className="font-body text-body-md text-light-on-surface-variant max-w-xl">{t("almaty.report.emptyText")}</p>
        </section>
      ) : (
        <>
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className={CARD}>
              <span className={KICKER}>{t("almaty.report.participants")}</span>
              <span className="font-mono text-headline-md text-light-on-surface tabular-nums">{agg.participants}</span>
              <span className="font-body text-body-sm text-light-on-surface-variant">{t("almaty.report.paired", { n: agg.paired })}</span>
            </div>
            <div className={CARD}>
              <span className={KICKER}>{t("almaty.results.accuracy")}</span>
              <span className="font-mono text-title-lg text-light-on-surface tabular-nums whitespace-nowrap">
                {pct(agg.scorePre)} → {pct(agg.scorePost)}
              </span>
              {delta !== null && (
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  {t("almaty.report.delta", { d: `${delta > 0 ? "+" : delta < 0 ? "−" : "±"}${String(Math.abs(delta)).replace(".", ",")}` })}
                </span>
              )}
            </div>
            <div className={CARD}>
              <span className={KICKER}>{t("almaty.report.improvedTitle")}</span>
              <span className="font-mono text-headline-md text-light-on-surface tabular-nums">
                {agg.improved} / {agg.paired}
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant">{t("almaty.report.improvedText", { same: agg.same, worse: agg.worse })}</span>
            </div>
            <div className={CARD}>
              <span className={KICKER}>{t("almaty.results.reaction")}</span>
              <span className="font-mono text-title-lg text-light-on-surface tabular-nums whitespace-nowrap">
                {sec(agg.reactionPre)} → {sec(agg.reactionPost)}
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant">
                {t("almaty.report.sus", { score: agg.susMean === null ? "—" : String(agg.susMean).replace(".", ","), n: agg.susN })}
              </span>
            </div>
          </section>

          <section className={CARD}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant pb-3">
              <h2 className="font-headline text-title-md text-light-on-surface">{t("almaty.results.categories")}</h2>
              <div className="flex items-center gap-4 font-label text-label-sm">
                <span className="flex items-center gap-1.5 text-light-on-surface-variant">
                  <span className="w-3 h-2 rounded-sm bg-light-surface-container-highest inline-block" />
                  <span>{t("almaty.report.legendPre")}</span>
                </span>
                <span className="flex items-center gap-1.5 text-light-on-surface">
                  <span className="w-3 h-2 rounded-sm bg-warning inline-block" />
                  <span>{t("almaty.report.legendPost")}</span>
                </span>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {agg.categories.map((c) => {
                const name = t(`almaty.category.${c.category}`);
                return (
                  <div key={c.category} className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-label text-label-md text-light-on-surface">{name}</span>
                      <span className="font-mono text-label-sm text-light-on-surface tabular-nums">
                        {pct(c.pre)} → {pct(c.post)} · n={c.n}
                      </span>
                    </div>
                    {(
                      [
                        ["pre", c.pre, "h-2", "bg-light-surface-container-highest", t("almaty.report.legendPre")],
                        ["post", c.post, "h-2.5", "bg-warning", t("almaty.report.legendPost")],
                      ] as const
                    ).map(([k, v, h, fill, label]) => (
                      <div
                        key={k}
                        title={`${name} · ${label}: ${pct(v)} (n=${c.n})`}
                        className={`w-full ${h} rounded-full bg-light-surface-container-low overflow-hidden`}
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={v ?? 0}
                        aria-label={`${name} · ${label}`}
                      >
                        <div className={`h-full rounded-full ${fill}`} style={{ width: `${v ?? 0}%` }} />
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
            <span className="font-body text-body-sm text-light-on-surface-variant">{t("almaty.report.method")}</span>
          </section>

          <section className={CARD}>
            <h2 className="font-headline text-title-md text-light-on-surface border-b border-light-outline-variant pb-3">{t("almaty.report.profileTitle")}</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {(
                [
                  ["experience", t("almaty.assess.experience"), Object.entries(agg.profile.experience).map(([k, n]) => [t(`almaty.assess.exp.${k}`), n])],
                  ["age", t("almaty.assess.age"), Object.entries(agg.profile.age)],
                  ["mode", t("almaty.assess.mode"), Object.entries(agg.profile.mode).map(([k, n]) => [t(`almaty.assess.modes.${k}`), n])],
                ] as const
              ).map(([key, title, entries]) => (
                <div key={key} className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-light-on-surface">{title.replace(/^\d+\.\s*/, "")}</span>
                  {entries.map(([label, n]) => (
                    <div key={String(label)} className="flex items-center justify-between font-body text-body-sm text-light-on-surface-variant">
                      <span>{label}</span>
                      <span className="font-mono text-light-on-surface tabular-nums">{n}</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </section>

          <section className={`${CARD} overflow-x-auto`}>
            <h2 className="font-headline text-title-md text-light-on-surface">{t("almaty.report.tableTitle")}</h2>
            <table className="w-full min-w-[40rem] text-left font-body text-body-sm">
              <thead className="font-label text-label-sm text-light-on-surface-variant border-b border-light-outline-variant">
                <tr>
                  {["id", "profile", "pre", "post", "reaction", "training", "sus"].map((k) => (
                    <th key={k} className="py-2 pr-3 font-medium">
                      {t(`almaty.report.col.${k}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.participantId} className="border-b border-light-outline-variant last:border-b-0">
                    <td className="py-2 pr-3 font-mono text-light-on-surface">{r.participantId.slice(0, 8)}</td>
                    <td className="py-2 pr-3 text-light-on-surface-variant">
                      {t(`almaty.assess.exp.${r.profile.experience}`)} · {r.profile.age} · {t(`almaty.assess.modes.${r.profile.mode}`)}
                    </td>
                    <td className="py-2 pr-3 font-mono tabular-nums">{pct(r.pre)}</td>
                    <td className="py-2 pr-3 font-mono tabular-nums">{pct(r.post)}</td>
                    <td className="py-2 pr-3 font-mono tabular-nums whitespace-nowrap">
                      {sec(r.reactionPre)} → {sec(r.reactionPost)}
                    </td>
                    <td className="py-2 pr-3 font-mono tabular-nums">{r.trainingSessions}</td>
                    <td className="py-2 pr-3 font-mono tabular-nums">{r.sus ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}
    </div>
  );
}
