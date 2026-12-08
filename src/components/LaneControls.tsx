import type { SceneLane } from "../types.ts";
import { useT } from "../i18n/useT.ts";
import Button from "./LegacyButton.tsx";

type Props = {
  lanes: SceneLane[];
  selectedId: string | null;
  onSelect: (laneId: string) => void;
  onCheck: () => void;
};

/** "lane" scenarios: the same lanes as buttons (tap the road or a button), then Проверить. */
export default function LaneControls({ lanes, selectedId, onSelect, onCheck }: Props) {
  const { t, pick } = useT();
  return (
    <>
      <p className="label">{t("scenario.chooseLane")}</p>
      <div className="grid gap-2 mt-2.5 mb-[18px]" role="group" aria-label={t("scenario.chooseLane")}>
        {lanes.map((lane) => (
          <Button
            key={lane.id}
            variant={selectedId === lane.id ? "main" : "line"}
            aria-pressed={selectedId === lane.id}
            onClick={() => onSelect(lane.id)}
          >
            {pick(lane.label)}
          </Button>
        ))}
      </div>
      <Button variant="accent" full onClick={onCheck} disabled={!selectedId}>
        {t("scenario.check")}
      </Button>
    </>
  );
}
