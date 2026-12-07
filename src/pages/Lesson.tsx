import { useEffect } from "react";
import { useParams } from "react-router-dom";
import { topics } from "../data/index.ts";
import { useT } from "../i18n/useT.ts";
import { useProgress } from "../ProgressContext.ts";

// Stub — lesson text + "Start quiz" come on Day 2. Opening it already counts as "read" for the roadmap.
export default function Lesson() {
  const { topicId } = useParams();
  const { t, pick } = useT();
  const { markLessonRead } = useProgress();
  const topic = topics.find((tp) => tp.id === topicId);

  useEffect(() => {
    if (topic) markLessonRead(topic.id);
  }, [topic, markLessonRead]);

  return (
    <section>
      <h1 className="h1">{topic ? pick(topic.title) : t("lesson.title")}</h1>
      <p className="sub mt-1.5">{t("common.comingSoon")}</p>
    </section>
  );
}
