import { Link } from "react-router-dom";
import { scenarios } from "../data/index.ts";

// Stub — titles switch to pick(), and the "Almaty" tag gets an i18n label (Day 1, step 5).
export default function Scenarios() {
  return (
    <section>
      <h1 className="text-2xl font-bold mb-4">scenarios.title</h1>
      <ul className="grid gap-3 sm:grid-cols-2">
        {scenarios.map((s) => (
          <li key={s.id}>
            <Link
              to={`/scenario/${s.id}`}
              className="block rounded-2xl bg-card p-4 min-h-11 hover:ring-2 hover:ring-road"
            >
              {s.title.ru}
              {s.real && (
                <span className="ml-2 rounded-full bg-road px-2 py-0.5 text-xs font-semibold">
                  scenarios.realTag
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
