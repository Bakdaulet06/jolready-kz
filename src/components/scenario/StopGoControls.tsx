import { useT } from "../../i18n/useT.ts";
import Icon from "../ui/Icon.tsx";

const BIG =
  "p-5 rounded border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low flex items-center justify-between gap-3 transition-colors duration-state-change";

/** "stopgo" scenarios: two big buttons; the choice is the answer, no separate check. */
export default function StopGoControls({ onAnswer }: { onAnswer: (action: "stop" | "go") => void }) {
  const { t } = useT();
  return (
    <div className="grid grid-cols-2 gap-3">
      <button type="button" className={BIG} onClick={() => onAnswer("stop")}>
        <span className="font-headline text-title-md text-light-on-surface">{t("scenario.stop")}</span>
        <Icon name="front_hand" size={22} className="text-light-on-surface-variant" />
      </button>
      <button type="button" className={BIG} onClick={() => onAnswer("go")}>
        <span className="font-headline text-title-md text-light-on-surface">{t("scenario.go")}</span>
        <Icon name="directions_car" size={22} className="text-light-on-surface-variant" />
      </button>
    </div>
  );
}
