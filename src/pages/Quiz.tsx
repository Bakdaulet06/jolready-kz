import { useParams } from "react-router-dom";
import { useT } from "../i18n/useT.ts";

// Stub — quiz flow with explanation, fine and risk comes on Day 2.
export default function Quiz() {
  const { topicId } = useParams();
  const { t } = useT();
  return (
    <section>
      <h1 className="text-2xl font-bold mb-2">{t("quiz.title")}</h1>
      <p className="opacity-60">
        {t("common.comingSoon")} · {topicId}
      </p>
    </section>
  );
}
