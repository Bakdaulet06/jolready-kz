import { Link, useNavigate, useParams } from "react-router-dom";
import { scenarios, topics } from "../data/index.ts";
import { useT } from "../i18n/useT.ts";
import ScenarioPlayer from "../components/ScenarioPlayer.tsx";
import Breadcrumb from "../components/ui/Breadcrumb.tsx";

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

  const topic = topics.find((tp) => tp.id === scenario.topicId);
  const inTopic = scenarios.filter((s) => s.topicId === scenario.topicId);
  const next = scenarios[index + 1];
  const goNext = () => navigate(next ? `/scenario/${next.id}` : "/");

  return (
    <section>
      <Breadcrumb
        items={[
          { label: t("nav.path"), to: "/" },
          { label: pick(topic?.title), to: `/lesson/${scenario.topicId}` },
          { label: t("scenario.crumb", { n: inTopic.indexOf(scenario) + 1, t: inTopic.length }) },
        ]}
      />
      <div className="mt-[18px]">
        <ScenarioPlayer key={scenario.id} scenario={scenario} onNext={goNext} />
      </div>
    </section>
  );
}
