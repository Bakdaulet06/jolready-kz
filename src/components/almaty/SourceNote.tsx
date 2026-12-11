import type { Source } from "../../types.ts";
import { useT } from "../../i18n/useT.ts";
import { formatSourceDate } from "../../logic/hotspots.ts";

/** «Источник: …, date» under every statistic (Facts rule); a link when the source has a URL. */
export default function SourceNote({ source, className = "" }: { source: Source; className?: string }) {
  const { t, pick } = useT();
  const text = t("almaty.source", { name: pick(source.name), date: formatSourceDate(source.date) });
  return (
    <span className={`font-body text-body-sm text-light-on-surface-variant ${className}`}>
      {source.url ? (
        <a href={source.url} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-light-on-surface">
          {text}
        </a>
      ) : (
        text
      )}
    </span>
  );
}

/** «ДЕМО-данные» label on hotspots that still carry placeholder numbers. */
export function DemoBadge() {
  const { t } = useT();
  return (
    <span className="inline-block px-1 rounded border border-dashed border-light-error font-mono text-label-sm text-light-error whitespace-nowrap">
      {t("almaty.demo")}
    </span>
  );
}
