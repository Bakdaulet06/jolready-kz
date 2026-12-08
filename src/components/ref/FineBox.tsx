import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useT } from "../../i18n/useT.ts";
import { fineById } from "../../data/index.ts";
import { refPath } from "../../logic/reference.ts";
import { useFineText } from "../ui/FineText.tsx";
import Arrow from "../ui/Arrow.tsx";

type Props = {
  fineId: string | undefined;
  /** "Если нарушить" / "Штраф за нарушение". */
  label: string;
  /** big = sign card (amount, article, violation, related rule); row = signal screen (amount left, article right). */
  variant?: "big" | "row";
  /** Footer link to the related rule (sign card). */
  rule?: { id?: string; text: string };
  className?: string;
};

/** The red fine block. Amounts are always "N МРП · X ₸" computed from MRP_KZT; the article links to the fines screen. */
export default function FineBox({ fineId, label, variant = "big", rule, className = "" }: Props) {
  const { t, pick } = useT();
  const fineText = useFineText();
  const fine = fineById(fineId);
  if (!fine) return null;
  const amount = fineText(fine.id);
  const article = (
    <Link to={refPath(fine.id) ?? "/ref/fines"} className="font-mono text-label-sm underline-offset-4 hover:underline">
      {t("ref.article", { article: fine.article })}
    </Link>
  );
  const box = `rounded border border-light-error bg-light-error-container text-light-on-error-container ${className}`;

  if (variant === "row") {
    return (
      <section className={`p-5 flex items-center justify-between gap-4 ${box}`}>
        <div className="flex flex-col gap-0.5">
          <span className="font-label text-label-sm">{label}</span>
          <span className="font-mono text-title-lg tabular-nums whitespace-nowrap">{amount}</span>
        </div>
        <span className="text-right">{article}</span>
      </section>
    );
  }

  let footer: ReactNode = null;
  if (rule) {
    const path = rule.id ? refPath(rule.id) : null;
    footer = (
      <div className="pt-3 border-t border-light-error flex items-center justify-between gap-3">
        <span className="font-label text-label-sm">{t("ref.relatedRule")}</span>
        {path ? (
          <Link to={path} className="font-mono text-label-sm underline underline-offset-4">
            {rule.text}
            <Arrow />
          </Link>
        ) : (
          <span className="font-mono text-label-sm">{rule.text}</span>
        )}
      </div>
    );
  }

  return (
    <section className={`p-5 flex flex-col justify-between gap-4 ${box}`}>
      <div className="flex flex-col gap-1">
        <span className="font-label text-label-sm">{label}</span>
        <span className="font-mono text-headline-md tabular-nums">{amount}</span>
        {article}
      </div>
      <p className="font-body text-body-sm">{pick(fine.violation)}</p>
      {footer}
    </section>
  );
}
