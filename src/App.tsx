import { Route, Routes } from "react-router-dom";
import Dashboard from "./pages/Dashboard.tsx";
import Topics from "./pages/Topics.tsx";
import Lesson from "./pages/Lesson.tsx";
import Quiz from "./pages/Quiz.tsx";
import Scenarios from "./pages/Scenarios.tsx";
import Scenario from "./pages/Scenario.tsx";
import Header from "./components/Header.tsx";
import { useT } from "./i18n/useT.ts";

export default function App() {
  return (
    <div className="min-h-dvh flex flex-col">
      <Header />
      <main className="flex-1 mx-auto w-full max-w-[1040px] px-4 pt-[22px] pb-10 sm:px-7 sm:pt-10 sm:pb-16">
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
      <Footer />
    </div>
  );
}

function Footer() {
  const { t } = useT();
  return <footer className="border-t border-line text-xs text-muted px-7 py-4 text-center">{t("footer.text")}</footer>;
}
