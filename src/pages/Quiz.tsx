import { useState } from "react";
import { useParams } from "react-router-dom";
import { quizzes, topics } from "../data/index.ts";
import { useT } from "../i18n/useT.ts";
import { useProgress } from "../ProgressContext.ts";
import { checkQuizAnswer } from "../logic/checkAnswer.ts";
import { topicScore } from "../logic/readiness.ts";
import QuizOption, { type OptionState } from "../components/QuizOption.tsx";
import SampleBadge from "../components/SampleBadge.tsx";
import Button from "../components/ui/Button.tsx";
import Facts from "../components/ui/Facts.tsx";
import ProgressBar from "../components/ui/ProgressBar.tsx";
import Verdict from "../components/ui/Verdict.tsx";

const LETTERS = "ABCDEFGH";

/**
 * Topic quiz (design screen 3). Every answer is recorded right away, so leaving halfway keeps
 * what was answered; the roadmap marks the quiz done once every question has an answer.
 */
export default function Quiz() {
  const { topicId } = useParams();
  const { t, pick } = useT();
  const { attempts, recordAttempt } = useProgress();
  const topic = topics.find((tp) => tp.id === topicId);
  const questions = quizzes.filter((q) => q.topicId === topicId);

  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [results, setResults] = useState<boolean[]>([]);

  if (!topic || questions.length === 0) {
    return (
      <section>
        <h1 className="h1">{t("quiz.notFound")}</h1>
        <Button variant="line" to="/" className="mt-6">
          {t("lesson.backToPath")}
        </Button>
      </section>
    );
  }

  const finished = results.length === questions.length && chosen === null;
  const restart = () => {
    setIndex(0);
    setChosen(null);
    setResults([]);
  };

  if (finished) {
    const correct = results.filter(Boolean).length;
    const score = topicScore(attempts, topic.id);
    return (
      <section className="max-w-[720px]">
        <p className="sub text-sm">{t("quiz.header", { topic: pick(topic.title) })}</p>
        <h1 className="h1 mt-6">{t("quiz.doneTitle")}</h1>
        <p className="text-base mt-2">{t("quiz.doneScore", { c: correct, t: questions.length })}</p>
        <div className="border border-line rounded-box p-4 mt-6">
          <div className="flex justify-between text-sm">
            <span>{pick(topic.title)}</span>
            <b className="num">{score}%</b>
          </div>
          <ProgressBar value={score} label={pick(topic.title)} className="mt-2.5" />
        </div>
        <div className="flex flex-wrap gap-2.5 mt-6">
          <Button to="/">{t("quiz.toPath")}</Button>
          <Button variant="line" onClick={restart}>
            {t("quiz.again")}
          </Button>
        </div>
      </section>
    );
  }

  const q = questions[index];
  const answered = chosen !== null;
  const isLast = index === questions.length - 1;

  const pickOption = (i: number) => {
    const correct = checkQuizAnswer(q, i);
    setChosen(i);
    setResults((r) => [...r, correct]);
    recordAttempt({ itemId: q.id, kind: "quiz", topicId: topic.id, correct });
  };
  const next = () => {
    setChosen(null);
    if (!isLast) setIndex(index + 1);
  };

  const stateOf = (i: number): OptionState => {
    if (!answered) return "idle";
    if (i === q.correctIndex) return "right";
    if (i === chosen) return "wrong";
    return "dim";
  };

  return (
    <section className="max-w-[720px]">
      <div className="flex justify-between text-sm text-muted">
        <span>{t("quiz.header", { topic: pick(topic.title) })}</span>
        <span className="num">{t("quiz.progress", { n: index + 1, t: questions.length })}</span>
      </div>
      <ProgressBar value={((index + (answered ? 1 : 0)) / questions.length) * 100} className="mt-2.5" />

      <h1 className="text-[22px] font-bold leading-[1.35] mt-8 mb-5">
        {pick(q.question)}
        <SampleBadge sample={q.sample} />
      </h1>

      {q.options.map((opt, i) => (
        <QuizOption
          key={i}
          letter={LETTERS[i]}
          text={pick(opt)}
          state={stateOf(i)}
          mark={answered && i === q.correctIndex ? "correct" : answered && i === chosen ? "yourAnswer" : undefined}
          onPick={answered ? undefined : () => pickOption(i)}
        />
      ))}

      {answered && (
        <div className="mt-6" role="status">
          <Verdict ok={chosen === q.correctIndex}>{chosen === q.correctIndex ? t("feedback.correct") : t("feedback.wrong")}</Verdict>
          <p className="text-base leading-[1.6] mt-2">{pick(q.explanation)}</p>
          <Facts rule={q.rule} fine={q.fine} risk={q.risk} />
          <Button full className="mt-6" onClick={next}>
            {isLast ? t("quiz.finish") : t("quiz.next")}
          </Button>
        </div>
      )}
    </section>
  );
}
