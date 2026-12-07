import type { L10n } from "../../types.ts";
import { useT } from "../../i18n/useT.ts";

type Props = {
  rule: string;
  fine?: L10n;
  risk?: L10n;
  className?: string;
};

/** Правило / Штраф / Риск rows. Missing optional facts are skipped. */
export default function Facts({ rule, fine, risk, className = "" }: Props) {
  const { t, pick } = useT();
  const rows = [
    { key: "rule", label: t("facts.rule"), value: rule },
    fine && { key: "fine", label: t("facts.fine"), value: pick(fine) },
    risk && { key: "risk", label: t("facts.risk"), value: pick(risk) },
  ].filter((r): r is { key: string; label: string; value: string } => !!r);

  return (
    <dl className={`border-t border-line mt-4 ${className}`}>
      {rows.map((r) => (
        <div key={r.key} className="grid grid-cols-[90px_1fr] gap-3 py-3 border-b border-line text-[15px]">
          <dt className="label pt-0.5">{r.label}</dt>
          <dd>{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}
