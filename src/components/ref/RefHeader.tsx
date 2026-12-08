import { Fragment, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useT } from "../../i18n/useT.ts";

export type Crumb = { label: string; to?: string; mono?: boolean };

type Props = {
  /** After "Справочник" (always first, links to /ref). */
  crumbs: Crumb[];
  title?: ReactNode;
  /** Right side: search field, filter pills or the "Потренироваться" button. */
  children?: ReactNode;
};

/** Reference page header: breadcrumb, title and a right-hand slot, with the bottom rule (design tpl-ref-*). */
export default function RefHeader({ crumbs, title, children }: Props) {
  const { t } = useT();
  const all: Crumb[] = [{ label: t("ref.crumb"), to: "/ref" }, ...crumbs];
  return (
    <header className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-4 pb-4 border-b border-light-outline-variant">
      <div className="flex flex-col gap-1 min-w-0">
        <nav aria-label={t("common.breadcrumb")} className="flex flex-wrap items-center gap-2 font-label text-label-sm text-light-on-surface-variant">
          {all.map((c, i) => {
            const last = i === all.length - 1;
            const cls = `${c.mono ? "font-mono" : ""} ${last ? "text-light-on-surface" : ""}`;
            return (
              <Fragment key={i}>
                {i > 0 && <span aria-hidden="true">/</span>}
                {c.to && !last ? (
                  <Link to={c.to} className={`${cls} hover:text-light-on-surface hover:underline underline-offset-4`}>
                    {c.label}
                  </Link>
                ) : (
                  <span className={cls} aria-current={last ? "page" : undefined}>
                    {c.label}
                  </span>
                )}
              </Fragment>
            );
          })}
        </nav>
        {title && <h1 className="font-headline text-headline-lg text-light-on-surface">{title}</h1>}
      </div>
      {children}
    </header>
  );
}
