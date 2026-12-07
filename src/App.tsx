import { NavLink, Route, Routes } from "react-router-dom";
import Dashboard from "./pages/Dashboard.tsx";
import Topics from "./pages/Topics.tsx";
import Lesson from "./pages/Lesson.tsx";
import Quiz from "./pages/Quiz.tsx";
import Scenarios from "./pages/Scenarios.tsx";
import Scenario from "./pages/Scenario.tsx";

// TODO (Day 1, step 5): nav labels come from i18n via t(); LanguageSwitch goes in the header.
const NAV = [
  { to: "/", label: "nav.dashboard" },
  { to: "/topics", label: "nav.topics" },
  { to: "/scenarios", label: "nav.scenarios" },
];

export default function App() {
  return (
    <div className="min-h-dvh flex flex-col">
      <header className="bg-asphalt text-white">
        <div className="mx-auto max-w-5xl px-4 h-14 flex items-center gap-4">
          <NavLink to="/" className="font-bold text-lg">
            Jol<span className="text-road">Ready</span> KZ
          </NavLink>
          <nav className="flex gap-1 ml-auto">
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
                {item.label}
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
