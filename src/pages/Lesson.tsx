import { useNavigate, useParams } from "react-router-dom";
import { lessons, scenarios, topics } from "../data/index.ts";
import { useT } from "../i18n/useT.ts";
import { useProgress } from "../ProgressContext.ts";
import { readingMinutes } from "../logic/roadmap.ts";
import Breadcrumb from "../components/ui/Breadcrumb.tsx";
import Button from "../components/ui/Button.tsx";
import SampleBadge from "../components/SampleBadge.tsx";
import SceneRenderer from "../components/scene/SceneRenderer.tsx";

/** Lesson (design screen 2). Finishing it — either button at the end — marks the step done. */
export default function Lesson() {
  const { topicId } = useParams();
  const navigate = useNavigate();
  const { t, pick } = useT();
  const { markLessonRead } = useProgress();
  const topic = topics.find((tp) => tp.id === topicId);
  const lesson = lessons.find((l) => l.topicId === topicId);

  if (!topic || !lesson) {
    return (
      <section>
        <h1 className="h1">{t("lesson.notFound")}</h1>
        <Button variant="line" to="/" className="mt-6">
          {t("lesson.backToPath")}
        </Button>
      </section>
    );
  }

  // Illustration: the topic's first scenario, drawn without routes and not clickable.
  const example = scenarios.find((s) => s.topicId === topic.id);
  const finish = (to: string) => {
    markLessonRead(topic.id);
    navigate(to);
  };

  return (
    <section>
      <Breadcrumb items={[{ label: t("nav.path"), to: "/" }, { label: pick(topic.title) }]} />

      <article className="max-w-[680px] mt-[18px]">
        <p className="label">{t("lesson.label", { n: readingMinutes(lesson) })}</p>
        <h1 className="h1 mt-2 mb-6">
          {pick(lesson.title)}
          <SampleBadge sample={lesson.sample} />
        </h1>

        {example && (
          <div className="max-w-[420px] mb-6 border border-line rounded-box overflow-hidden">
            <SceneRenderer scene={example.scene} label={pick(example.title)} />
          </div>
        )}

        {lesson.body.map((p, i) => (
          <p key={i} className="text-[17px] leading-[1.7] mb-4">
            {pick(p)}
          </p>
        ))}

        <ul className="border-l-[3px] border-accent pl-[18px] py-1 my-6">
          {lesson.keyRules.map((rule, i) => (
            <li key={i} className="text-base leading-normal my-2">
              <span className="text-muted" aria-hidden>
                —{" "}
              </span>
              {pick(rule)}
            </li>
          ))}
        </ul>

        {example && (
          <p className="text-sm text-muted">
            {t("lesson.ifBroken", { fine: pick(example.fine) })}
            <SampleBadge sample={example.sample} />
          </p>
        )}

        <div className="flex flex-wrap gap-2.5 mt-7">
          <Button onClick={() => finish(`/quiz/${topic.id}`)}>{t("lesson.toQuiz")}</Button>
          <Button variant="line" onClick={() => finish("/")}>
            {t("lesson.backToPath")}
          </Button>
        </div>
      </article>
    </section>
  );
}
