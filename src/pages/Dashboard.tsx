import { useLocation } from "react-router-dom";
import { lessons, quizzes, scenarios, topics } from "../data/index.ts";
import type { TopicId } from "../types.ts";
import { useT } from "../i18n/useT.ts";
import { useProgress } from "../ProgressContext.ts";
import { buildRoadmap } from "../logic/roadmap.ts";
import { barTone, overallReadiness, recentMistakes, reviewNext, startedTopics, topicScores } from "../logic/readiness.ts";
import RoadmapStage from "../components/RoadmapStage.tsx";
import ReadinessCard from "../components/ReadinessCard.tsx";
import TopicBar from "../components/TopicBar.tsx";
import ReviewNext from "../components/ReviewNext.tsx";
import Box from "../components/ui/Box.tsx";
import ProgressBar from "../components/ui/ProgressBar.tsx";

/** Home = the roadmap ("Путь") with the readiness panel beside it (design screen 1). */
export default function Dashboard() {
  const { t, pick } = useT();
  const { attempts, lessonsRead, reset, seedDemo } = useProgress();
  const { search } = useLocation();
  const showDemo = import.meta.env.DEV || new URLSearchParams(search).get("demo") === "1";

  const topicIds = topics.map((tp) => tp.id);
  const stages = buildRoadmap({ topics, lessons, quizzes, scenarios, attempts, lessonsRead });
  const scores = topicScores(attempts, topicIds);
  const overall = overallReadiness(scores, topicIds);
  const startedIds = startedTopics(attempts, topicIds);
  const started = (id: TopicId) => startedIds.includes(id);
  const review = reviewNext(scores, topicIds, startedIds).map((id) => ({
    topic: topics.find((tp) => tp.id === id)!,
    score: scores[id],
    mistakes: recentMistakes(attempts, id),
    started: started(id),
  }));

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_300px] lg:gap-14 items-start">
      <section>
        {/* Phone: compact title with the score (design screen 8). */}
        <div className="sm:hidden">
          <div className="flex items-baseline justify-between">
            <h1 className="h1 text-[22px]">{t("dashboard.titleShort")}</h1>
            <span className="num font-bold text-[22px]">{overall}%</span>
          </div>
          <ProgressBar value={overall} label={t("readiness.title")} className="mt-2.5" />
        </div>
        <div className="hidden sm:block">
          <h1 className="h1">{t("dashboard.title")}</h1>
          <p className="sub mt-1.5">{t("dashboard.sub")}</p>
        </div>

        <ol className="mt-7">
          {stages.map((stage, i) => (
            <RoadmapStage key={stage.topic.id} stage={stage} number={i + 1} isLast={i === stages.length - 1} />
          ))}
        </ol>
      </section>

      <aside className="lg:sticky lg:top-6 grid gap-4">
        <div className="hidden sm:block">
          <ReadinessCard value={overall} />
        </div>
        <Box>
          <p className="label">{t("readiness.byTopic")}</p>
          {topics.map((tp) => (
            <TopicBar key={tp.id} name={pick(tp.title)} score={scores[tp.id]} tone={barTone(scores[tp.id], started(tp.id))} />
          ))}
        </Box>
        <ReviewNext items={review} />
        <div className="flex justify-center gap-5 text-[13px] text-muted">
          <button type="button" onClick={reset} className="hover:text-ink underline min-h-11">
            {t("reset.button")}
          </button>
          {showDemo && (
            <button type="button" onClick={seedDemo} className="hover:text-ink underline min-h-11">
              {t("reset.demo")}
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}
