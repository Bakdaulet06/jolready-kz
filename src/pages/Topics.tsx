import { Link } from "react-router-dom";
import { topics } from "../data/index.ts";

// Stub — titles switch to pick(topic.title) once the i18n hook exists (Day 1, step 5).
export default function Topics() {
  return (
    <section>
      <h1 className="text-2xl font-bold mb-4">topics.title</h1>
      <ul className="grid gap-3 sm:grid-cols-2">
        {topics.map((topic) => (
          <li key={topic.id}>
            <Link
              to={`/lesson/${topic.id}`}
              className="block rounded-2xl bg-card p-4 min-h-11 hover:ring-2 hover:ring-road"
            >
              <span className="mr-2">{topic.icon}</span>
              {topic.title.ru}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
