import { useParams } from "react-router-dom";
import { useT } from "../i18n/useT.ts";

// Stub — lesson text + "Start quiz" come on Day 2.
export default function Lesson() {
  const { topicId } = useParams();
  const { t } = useT();
  return (
    <section>
      <h1 className="text-2xl font-bold mb-2">{t("lesson.title")}</h1>
      <p className="opacity-60">
        {t("common.comingSoon")} · {topicId}
      </p>
    </section>
  );
}
