import { Link } from "react-router-dom";
import type { Topic } from "../types.ts";
import { useT } from "../i18n/useT.ts";
import Box from "./ui/Box.tsx";

export type ReviewItem = { topic: Topic; score: number; mistakes: number; started: boolean };

/** "Повторить": the weakest topics, each with a link back to its lesson. */
export default function ReviewNext({ items }: { items: ReviewItem[] }) {
  const { t, pick } = useT();
  return (
    <Box soft>
      <p className="label">{t("review.title")}</p>
      {items.map(({ topic, score, mistakes, started }) => (
        <div key={topic.id} className="mt-2">
          <p className="text-[15px] leading-normal">
            {pick(topic.title)} — <span className="num">{score}%</span>,{" "}
            {started ? t("review.mistakes", { n: mistakes }) : t("review.notStarted")}
          </p>
          <Link to={`/lesson/${topic.id}`} className="inline-block mt-1 text-sm font-semibold">
            {t("review.lesson")}
          </Link>
        </div>
      ))}
    </Box>
  );
}
