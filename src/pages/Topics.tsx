import { Link } from "react-router-dom";
import { topics } from "../data/index.ts";
import { useT } from "../i18n/useT.ts";
import SampleBadge from "../components/SampleBadge.tsx";

// Not in the main nav any more (the roadmap on "Путь" covers topics), but kept as a plain list.
export default function Topics() {
  const { t, pick } = useT();
  return (
    <section>
      <h1 className="h1">{t("topics.title")}</h1>
      <ul className="mt-6 border-t border-line">
        {topics.map((topic) => (
          <li key={topic.id}>
            <Link
              to={`/lesson/${topic.id}`}
              className="flex items-center justify-between py-3.5 border-b border-line text-[15px] hover:bg-soft"
            >
              <span>
                <b>{pick(topic.title)}</b>
                <SampleBadge sample={topic.sample} />
              </span>
              <span aria-hidden>→</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
