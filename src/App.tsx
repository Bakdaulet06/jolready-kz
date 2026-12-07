import { NavLink, Route, Routes } from "react-router-dom";
import Dashboard from "./pages/Dashboard.tsx";
import Topics from "./pages/Topics.tsx";
import Lesson from "./pages/Lesson.tsx";
import Quiz from "./pages/Quiz.tsx";
import Scenarios from "./pages/Scenarios.tsx";
import Scenario from "./pages/Scenario.tsx";
import LanguageSwitch from "./components/LanguageSwitch.tsx";
import { useT } from "./i18n/useT.ts";

const NAV = [
  { to: "/", key: "nav.dashboard" },
  { to: "/topics", key: "nav.topics" },
  { to: "/scenarios", key: "nav.scenarios" },
];

export default function App() {
  const { t } = useT();

  return (
    <div className="min-h-dvh flex flex-col">
      <header className="bg-asphalt text-white">
        <div className="mx-auto max-w-5xl px-4 py-2 flex flex-wrap items-center gap-x-4 gap-y-1">
          <NavLink to="/" className="font-bold text-lg min-h-11 flex items-center">
            {t("app.name")}
          </NavLink>
          <div className="ml-auto">
            <LanguageSwitch />
          </div>
          <nav className="flex gap-1 w-full sm:w-auto sm:order-none order-last -mx-3 sm:mx-0">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) =>
                  `px-3 min-h-11 flex items-center rounded-lg text-sm ${
                    isActive ? "bg-white/15 text-road" : "hover:bg-white/10"
                  }`
                }
              >
                {t(item.key)}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-5xl px-4 py-6">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/topics" element={<Topics />} />
          <Route path="/lesson/:topicId" element={<Lesson />} />
          <Route path="/quiz/:topicId" element={<Quiz />} />
          <Route path="/scenarios" element={<Scenarios />} />
          <Route path="/scenario/:id" element={<Scenario />} />
          <Route path="*" element={<Dashboard />} />
        </Routes>
      </main>
    </div>
  );
}
