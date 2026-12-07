import { Fragment } from "react";
import { Link } from "react-router-dom";
import { useT } from "../../i18n/useT.ts";

export type Crumb = { label: string; to?: string };

/** "← Путь / Перекрёстки / Ситуация 1 из 3": muted, items with `to` are links. */
export default function Breadcrumb({ items }: { items: Crumb[] }) {
  const { t } = useT();
  return (
    <nav aria-label={t("common.breadcrumb")} className="sub text-sm">
      <span aria-hidden>← </span>
      {items.map((c, i) => (
        <Fragment key={i}>
          {i > 0 && " / "}
          {c.to ? (
            <Link to={c.to} className="hover:text-ink">
              {c.label}
            </Link>
          ) : (
            <span>{c.label}</span>
          )}
        </Fragment>
      ))}
    </nav>
  );
}
