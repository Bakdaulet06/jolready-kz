import { useState } from "react";
import { Link } from "react-router-dom";
import { useT } from "../i18n/useT.ts";
import { reference } from "../data/index.ts";
import { refPath, uniqueInOrder } from "../logic/reference.ts";
import { normalize } from "../logic/search.ts";
import FilterPills from "../components/ui/FilterPills.tsx";
import SearchInput from "../components/ui/SearchInput.tsx";
import SampleBadge from "../components/ui/SampleBadge.tsx";
import RefHeader from "../components/ref/RefHeader.tsx";
import SignImage from "../components/ref/SignImage.tsx";

/** Дорожные знаки (design tpl-ref-signs): group tabs, a search inside the section, the grid of signs. */
export default function RefSigns() {
  const { t, pick } = useT();
  const [group, setGroup] = useState("all");
  const [query, setQuery] = useState("");
  const { signs } = reference;

  const tabs = [
    { id: "all", label: t("ref.allCount", { n: signs.length }) },
    ...uniqueInOrder(signs.map((s) => s.group)).map((g) => ({ id: g, label: t(`signGroup.${g}`) })),
  ];
  const q = normalize(query);
  const shown = signs.filter(
    (s) => (group === "all" || s.group === group) && (!q || [s.number, s.name.ru, s.name.kz].some((x) => normalize(x).includes(q))),
  );

  return (
    <div className="max-w-5xl w-full mx-auto px-4 md:px-8 py-8 flex flex-col gap-6">
      <RefHeader crumbs={[{ label: t("pages.refSigns") }]} title={t("pages.refSigns")}>
        <div className="w-full sm:w-80">
          <SearchInput value={query} onChange={setQuery} placeholder={t("ref.filterPlaceholder")} label={t("ref.filterLabel")} />
        </div>
      </RefHeader>

      <FilterPills items={tabs} active={group} onSelect={setGroup} label={t("ref.groupsLabel")} />

      {shown.length === 0 ? (
        <p className="p-6 rounded border border-light-outline-variant bg-light-surface-container-low font-body text-body-sm text-light-on-surface-variant text-center">
          {t("ref.noSigns")}
        </p>
      ) : (
        <section aria-label={t("ref.gridLabel")} className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {shown.map((s) => (
            <Link
              key={s.id}
              to={refPath(s.id)!}
              className="p-4 rounded border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low flex flex-col items-center text-center gap-2.5 transition-colors duration-state-change"
            >
              <SignImage sign={s} className="w-14 h-14" />
              <span className="font-mono text-label-sm text-light-on-surface-variant">{s.number}</span>
              <span className="font-label text-label-sm text-light-on-surface">
                {pick(s.name)}
                <SampleBadge sample={s.sample} />
              </span>
            </Link>
          ))}
        </section>
      )}
    </div>
  );
}
