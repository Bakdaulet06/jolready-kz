import { Navigate, Route, Routes } from "react-router-dom";
import AppShell from "./components/layout/AppShell.tsx";
import Home from "./pages/Home.tsx";
import LessonsPath from "./pages/LessonsPath.tsx";
import ModulePage from "./pages/ModulePage.tsx";
import StepPage from "./pages/StepPage.tsx";
import LessonDone from "./pages/LessonDone.tsx";
import ModuleTest from "./pages/ModuleTest.tsx";
import Situations from "./pages/Situations.tsx";
import Builder from "./pages/Builder.tsx";
import BuilderSolve from "./pages/BuilderSolve.tsx";
import BuilderQuiz from "./pages/BuilderQuiz.tsx";
import RefHome from "./pages/RefHome.tsx";
import RefSigns from "./pages/RefSigns.tsx";
import RefSign from "./pages/RefSign.tsx";
import RefSignal from "./pages/RefSignal.tsx";
import RefRules from "./pages/RefRules.tsx";
import RefFines from "./pages/RefFines.tsx";
import RefTerms from "./pages/RefTerms.tsx";
import RefDtp from "./pages/RefDtp.tsx";
import RefSearch from "./pages/RefSearch.tsx";

/** Routes from the CLAUDE.md table. Unknown paths go home. */
export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Home />} />

        <Route path="lessons" element={<LessonsPath />} />
        <Route path="lessons/:moduleId" element={<ModulePage />} />
        <Route path="lessons/:moduleId/test" element={<ModuleTest />} />
        <Route path="lessons/:moduleId/:lessonId/done" element={<LessonDone />} />
        <Route path="lessons/:moduleId/:lessonId/:stepId" element={<StepPage />} />

        <Route path="situations" element={<Situations />} />
        <Route path="builder" element={<Builder />} />
        <Route path="builder/solve" element={<BuilderSolve />} />
        <Route path="builder/quiz" element={<BuilderQuiz />} />

        <Route path="ref" element={<RefHome />} />
        <Route path="ref/signs" element={<RefSigns />} />
        <Route path="ref/signs/:id" element={<RefSign />} />
        <Route path="ref/signals/:id" element={<RefSignal />} />
        <Route path="ref/rules" element={<RefRules />} />
        <Route path="ref/rules/:id" element={<RefRules />} />
        <Route path="ref/fines" element={<RefFines />} />
        <Route path="ref/fines/:id" element={<RefFines />} />
        <Route path="ref/terms" element={<RefTerms />} />
        <Route path="ref/terms/:id" element={<RefTerms />} />
        <Route path="ref/dtp/:id" element={<RefDtp />} />
        <Route path="ref/search" element={<RefSearch />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
