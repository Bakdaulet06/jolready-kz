import { Link } from "react-router-dom";
import { topics } from "../data/index.ts";
import { useT } from "../i18n/useT.ts";
import SampleBadge from "../components/SampleBadge.tsx";

export default function Topics() {
  const { t, pick } = useT();
  return (
    <section>
      <h1 className="text-2xl font-bold mb-4">{t("topics.title")}</h1>
      <ul className="grid gap-3 sm:grid-cols-2">
        {topics.map((topic) => (
          <li key={topic.id}>
            <Link
              to={`/lesson/${topic.id}`}
              className="flex items-center rounded-2xl bg-card p-4 min-h-11 hover:ring-2 hover:ring-road"
            >
              <span className="mr-3 text-xl" aria-hidden>
                {topic.icon}
              </span>
              {pick(topic.title)}
              <SampleBadge sample={topic.sample} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
