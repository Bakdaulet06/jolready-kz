import { Link } from "react-router-dom";
import { scenarios } from "../data/index.ts";
import { useT } from "../i18n/useT.ts";
import SampleBadge from "../components/SampleBadge.tsx";

export default function Scenarios() {
  const { t, pick } = useT();
  return (
    <section>
      <h1 className="text-2xl font-bold mb-4">{t("scenarios.title")}</h1>
      <ul className="grid gap-3 sm:grid-cols-2">
        {scenarios.map((s) => (
          <li key={s.id}>
            <Link
              to={`/scenario/${s.id}`}
              className="block rounded-2xl bg-card p-4 min-h-11 hover:ring-2 hover:ring-road"
            >
              <span className="font-semibold">{pick(s.title)}</span>
              <SampleBadge sample={s.sample} />
              {s.real && (
                <span className="ml-2 rounded-full bg-road px-2 py-0.5 text-xs font-semibold align-middle">
                  {t("scenarios.realTag")}
                </span>
              )}
              {s.real && <span className="block text-sm opacity-70 mt-1">{pick(s.real.place)}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
