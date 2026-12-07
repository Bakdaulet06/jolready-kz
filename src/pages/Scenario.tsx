import { Link, useNavigate, useParams } from "react-router-dom";
import { scenarios } from "../data/index.ts";
import { useT } from "../i18n/useT.ts";
import ScenarioPlayer from "../components/ScenarioPlayer.tsx";
import SampleBadge from "../components/SampleBadge.tsx";

export default function Scenario() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, pick } = useT();
  const index = scenarios.findIndex((s) => s.id === id);
  const scenario = scenarios[index];

  if (!scenario) {
    return (
      <section>
        <h1 className="text-2xl font-bold mb-3">{t("scenario.notFound")}</h1>
        <Link to="/scenarios" className="underline">
          {t("scenario.backToList")}
        </Link>
      </section>
    );
  }

  const next = scenarios[index + 1];
  const goNext = () => navigate(next ? `/scenario/${next.id}` : "/scenarios");

  return (
    <section className="grid gap-3">
      <Link to="/scenarios" className="text-sm underline opacity-70 w-fit">
        ← {t("scenario.backToList")}
      </Link>

      {/* MiniMap goes next to the scene for real scenarios (Day 2). */}
      {scenario.real && (
        <p>
          <span className="rounded-full bg-road px-2 py-0.5 text-xs font-semibold">{t("scenario.realPlace")}</span>
          <span className="ml-2 font-semibold">{pick(scenario.real.place)}</span>
        </p>
      )}

      <h1 className="text-2xl font-bold">
        {pick(scenario.title)}
        <SampleBadge sample={scenario.sample} />
      </h1>
      <p className="text-lg">{pick(scenario.prompt)}</p>

      <ScenarioPlayer key={scenario.id} scenario={scenario} onNext={goNext} />
    </section>
  );
}
