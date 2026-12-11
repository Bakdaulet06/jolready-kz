import { lazy, Suspense } from "react";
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
import AlmatyHome from "./pages/AlmatyHome.tsx";
import AlmatyMap from "./pages/AlmatyMap.tsx";
import AlmatyPlace from "./pages/AlmatyPlace.tsx";
import AlmatyScooters from "./pages/AlmatyScooters.tsx";
import AlmatyScooterTask from "./pages/AlmatyScooterTask.tsx";
import AlmatyTrainer from "./pages/AlmatyTrainer.tsx";
import AlmatyTrainRun from "./pages/AlmatyTrainRun.tsx";
import AlmatyTrainSummary from "./pages/AlmatyTrainSummary.tsx";
import AlmatyAssess from "./pages/AlmatyAssess.tsx";
import AlmatyAssessRun from "./pages/AlmatyAssessRun.tsx";
import AlmatyAssessResults from "./pages/AlmatyAssessResults.tsx";
import AlmatyAssessSurvey from "./pages/AlmatyAssessSurvey.tsx";
import AlmatyReport from "./pages/AlmatyReport.tsx";
import RefHome from "./pages/RefHome.tsx";
import RefSigns from "./pages/RefSigns.tsx";
import RefSign from "./pages/RefSign.tsx";
import RefSignal from "./pages/RefSignal.tsx";
import RefRules from "./pages/RefRules.tsx";
import RefFines from "./pages/RefFines.tsx";
import RefTerms from "./pages/RefTerms.tsx";
import RefDtp from "./pages/RefDtp.tsx";
import RefSearch from "./pages/RefSearch.tsx";

/** Dev-only preview of the Almaty sample scenes; the import is dropped from production builds. */
const DevScenes = import.meta.env.DEV ? lazy(() => import("./pages/DevScenes.tsx")) : null;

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

        <Route path="almaty" element={<AlmatyHome />} />
        <Route path="almaty/map" element={<AlmatyMap />} />
        <Route path="almaty/map/:placeId" element={<AlmatyPlace />} />
        <Route path="almaty/scooters" element={<AlmatyScooters />} />
        <Route path="almaty/scooters/task" element={<AlmatyScooterTask />} />
        <Route path="almaty/train" element={<AlmatyTrainer />} />
        <Route path="almaty/train/run" element={<AlmatyTrainRun />} />
        <Route path="almaty/train/summary" element={<AlmatyTrainSummary />} />
        <Route path="almaty/assess" element={<AlmatyAssess />} />
        <Route path="almaty/assess/pre" element={<AlmatyAssessRun phase="pre" key="pre" />} />
        <Route path="almaty/assess/post" element={<AlmatyAssessRun phase="post" key="post" />} />
        <Route path="almaty/assess/results" element={<AlmatyAssessResults />} />
        <Route path="almaty/assess/survey" element={<AlmatyAssessSurvey />} />
        <Route path="almaty/report" element={<AlmatyReport />} />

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

        {DevScenes && (
          <Route
            path="dev/scenes"
            element={
              <Suspense fallback={null}>
                <DevScenes />
              </Suspense>
            }
          />
        )}

        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
