// «Порядок проезда» panel (design tpl-builder-solve): one explanation row per step with citation chips.
// The active row is highlighted; clicking a row makes it active (the canvas follows).
import { Link } from "react-router-dom";
import Icon from "../../components/ui/Icon.tsx";
import { useT } from "../../i18n/useT.ts";
import type { Chip, OrderChanges, ResultRow } from "./rows.ts";

type Props = {
  rows: ResultRow[];
  count: number;
  active: number;
  onActivate: (index: number) => void;
  /** Live re-solve: who moved in the order with the last edit (rows with them are marked). */
  changes?: OrderChanges;
};

function ChipLink({ chip, active }: { chip: Chip; active: boolean }) {
  const { t } = useT();
  const text = chip.kind === "sign" ? t("builder.solve.signChip", { n: chip.text }) : t("builder.solve.ruleChip", { rule: chip.text });
  const cls = `inline-flex items-center gap-1 px-2 py-0.5 rounded border bg-light-surface-container-lowest font-mono text-label-sm ${
    active ? "border-warning text-on-warning-container" : "border-light-outline-variant text-light-on-surface"
  }`;
  if (!chip.to) return <span className={cls}>{text}</span>;
  return (
    <Link to={chip.to} className={`${cls} hover:underline`}>
      <span>{text}</span>
      <Icon name="open_in_new" size={12} />
    </Link>
  );
}

function useRowTitle(changes: OrderChanges) {
  const { t, pick } = useT();
  return (row: ResultRow) => {
    const names = row.participants.map((p) => {
      const notes = [p.isMe ? t("builder.solve.me") : null, typeof changes[p.id] === "number" ? t("builder.solve.was", { n: changes[p.id]! }) : null].filter(Boolean);
      return notes.length ? `${pick(p.name)} (${notes.join(", ")})` : pick(p.name);
    });
    const and = t("builder.solve.and");
    const list = names.length > 1 ? `${names.slice(0, -1).join(", ")}${and}${names[names.length - 1]}` : names[0] ?? "";
    if (row.kind === "waiting") return `${t("builder.solve.waiting")} — ${list}`;
    const together = row.participants.length > 1 ? ` (${t("builder.solve.together")})` : "";
    return `${t("builder.solve.step", { n: row.step })} — ${list}${together}`;
  };
}

export default function OrderPanel({ rows, count, active, onActivate, changes = {} }: Props) {
  const { t, pick, plural } = useT();
  const title = useRowTitle(changes);
  const changed = Object.keys(changes).length > 0;
  return (
    <aside
      className="w-full lg:w-[340px] shrink-0 rounded border border-light-outline-variant bg-light-surface-container-lowest p-4 flex flex-col gap-4"
      aria-label={t("builder.solve.orderLabel")}
    >
      <div className="flex items-center justify-between border-b border-light-outline-variant pb-3">
        <h2 className="font-headline text-title-md text-light-on-surface">{t("builder.solve.title")}</h2>
        {changed ? (
          <span className="px-2 py-0.5 rounded bg-warning-container border border-warning font-label text-label-sm text-on-warning-container">{t("builder.solve.updated")}</span>
        ) : (
          <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">{plural("builder.solve.participants", count)}</span>
        )}
      </div>

      <ol className="flex flex-col gap-3">
        {rows.map((row, i) => {
          const on = i === active;
          const moved = row.participants.some((p) => p.id in changes);
          return (
            <li
              key={`${row.kind}-${row.step}`}
              onClick={() => onActivate(i)}
              className={`p-3 rounded border flex flex-col gap-2 cursor-pointer transition-colors duration-state-change ${
                on ? "border-warning bg-warning-container" : moved ? "border-warning bg-light-surface-container-low" : "border-light-outline-variant bg-light-surface-container-low"
              }`}
            >
              <button type="button" aria-pressed={on} className="flex items-center gap-2 text-left outline-none focus-visible:underline">
                <span className="w-6 h-6 rounded bg-light-on-surface text-light-surface-container-lowest font-mono text-label-sm flex items-center justify-center shrink-0">
                  {row.kind === "step" ? row.step : <Icon name="front_hand" size={14} />}
                </span>
                <span className={`font-headline text-label-lg ${on ? "text-on-warning-container" : "text-light-on-surface"}`}>{title(row)}</span>
              </button>
              {row.texts.map((text) => (
                <p key={text.ru} className={`font-body text-body-sm ${on ? "text-on-warning-container" : "text-light-on-surface-variant"}`}>
                  {pick(text)}
                </p>
              ))}
              {row.chips.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                  {row.chips.map((chip) => (
                    <ChipLink key={`${chip.kind}-${chip.text}`} chip={chip} active={on} />
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </aside>
  );
}
