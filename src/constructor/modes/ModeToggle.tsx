// «Свободный | Проверь себя» switch (design tpl-builder, tpl-builder-solve, tpl-builder-quiz).
// Both modes work on the same scene: it lives in the session, so switching keeps it.
import { Link } from "react-router-dom";
import { useT } from "../../i18n/useT.ts";

const ON = "px-3 py-1 rounded bg-warning-container border border-warning text-on-warning-container font-label text-label-sm whitespace-nowrap";
const OFF = "px-3 py-1 rounded border border-transparent text-light-on-surface-variant hover:text-light-on-surface font-label text-label-sm whitespace-nowrap";

export default function ModeToggle({ current }: { current: "free" | "quiz" }) {
  const { t } = useT();
  return (
    <nav aria-label={t("builder.mode.label")} className="inline-flex rounded border border-light-outline-variant bg-light-surface-container-low p-0.5 shrink-0">
      <Link to="/builder" aria-current={current === "free" ? "page" : undefined} className={current === "free" ? ON : OFF}>
        {t("builder.mode.free")}
      </Link>
      <Link to="/builder/quiz" aria-current={current === "quiz" ? "page" : undefined} className={current === "quiz" ? ON : OFF}>
        {t("builder.mode.quiz")}
      </Link>
    </nav>
  );
}
