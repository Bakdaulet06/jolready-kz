import { useT } from "../i18n/useT.ts";
import Button from "./LegacyButton.tsx";

/** "stopgo" scenarios: two big buttons; the choice is the answer, no separate check. */
export default function StopGoControls({ onAnswer }: { onAnswer: (action: "stop" | "go") => void }) {
  const { t } = useT();
  return (
    <div className="grid grid-cols-2 gap-2">
      <Button className="h-14 text-lg" onClick={() => onAnswer("stop")}>
        {t("scenario.stop")}
      </Button>
      <Button variant="line" className="h-14 text-lg" onClick={() => onAnswer("go")}>
        {t("scenario.go")}
      </Button>
    </div>
  );
}
