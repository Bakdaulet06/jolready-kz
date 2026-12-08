import { useNavigate } from "react-router-dom";
import { useT } from "../../i18n/useT.ts";
import { useProgress } from "../../ProgressContext.ts";
import Icon from "../ui/Icon.tsx";

/** "Сбросить прогресс": clears progress (keeps the language) and goes home, as in the design. */
export default function ResetButton({ compact = false }: { compact?: boolean }) {
  const { t } = useT();
  const { reset } = useProgress();
  const navigate = useNavigate();
  return (
    <button
      type="button"
      onClick={() => {
        reset();
        navigate("/");
      }}
      aria-label={compact ? t("nav.reset") : undefined}
      className="self-start font-label text-label-sm text-light-on-surface-variant hover:text-light-on-surface flex items-center gap-1.5"
    >
      <Icon name="restart_alt" size={16} />
      {!compact && <span>{t("nav.reset")}</span>}
    </button>
  );
}
