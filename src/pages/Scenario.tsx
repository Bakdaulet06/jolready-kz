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
        <h1 className="h1 mb-3">{t("scenario.notFound")}</h1>
        <Link to="/scenarios" className="sub underline">
          {t("scenario.backToList")}
        </Link>
      </section>
    );
  }

  const next = scenarios[index + 1];
  const goNext = () => navigate(next ? `/scenario/${next.id}` : "/scenarios");

  return (
    <section>
      <Link to="/scenarios" className="sub text-sm no-underline hover:text-ink">
        ← {t("scenario.backToList")}
      </Link>

      <div className="mt-[18px] mb-6">
        {/* MiniMap goes next to the scene for real scenarios (Day 2). */}
        {scenario.real && (
          <p className="label">
            {t("scenario.realPlace")} · {pick(scenario.real.place)}
          </p>
        )}
        <h1 className="text-2xl font-bold tracking-[-0.3px] mt-2">
          {pick(scenario.title)}
          <SampleBadge sample={scenario.sample} />
        </h1>
        <p className="text-[15px] leading-[1.55] text-ink-2 mt-2">{pick(scenario.prompt)}</p>
      </div>

      <ScenarioPlayer key={scenario.id} scenario={scenario} onNext={goNext} />
    </section>
  );
}
