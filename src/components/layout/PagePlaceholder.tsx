import { useParams, useSearchParams } from "react-router-dom";
import { useT } from "../../i18n/useT.ts";

/**
 * Temporary empty page (build step 2): the design's page header plus the route params,
 * so routing can be checked. Each page replaces this with its real screen.
 */
export default function PagePlaceholder({ titleKey }: { titleKey: string }) {
  const { t } = useT();
  const params = useParams();
  const [search] = useSearchParams();
  const info = [...Object.entries(params), ...search.entries()].map(([k, v]) => `${k}=${v}`).join(" · ");
  return (
    <div className="max-w-4xl w-full mx-auto px-4 md:px-8 py-8 flex flex-col gap-6">
      <header className="flex flex-col gap-1 pb-5 border-b border-light-outline-variant">
        <h1 className="font-headline text-headline-lg text-light-on-surface">{t(titleKey)}</h1>
        {info && <p className="font-mono text-label-sm text-light-on-surface-variant">{info}</p>}
      </header>
    </div>
  );
}
