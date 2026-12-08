import type { SceneLane } from "../../types.ts";
import { useT } from "../../i18n/useT.ts";
import Button from "../ui/Button.tsx";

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
    <div className="p-4 rounded border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-3">
      <span className="font-label text-label-sm text-light-on-surface">{t("scenario.chooseLane")}</span>
      <div className="flex flex-col gap-2" role="group" aria-label={t("scenario.chooseLane")}>
        {lanes.map((lane) => {
          const on = selectedId === lane.id;
          return (
            <button
              key={lane.id}
              type="button"
              aria-pressed={on}
              onClick={() => onSelect(lane.id)}
              className={`p-3 rounded border text-left font-body text-body-sm transition-colors duration-state-change ${
                on
                  ? "border-warning bg-warning-container text-on-warning-container"
                  : "border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low text-light-on-surface"
              }`}
            >
              {pick(lane.label)}
            </button>
          );
        })}
      </div>
      <Button size="md" onClick={onCheck} disabled={!selectedId}>
        {t("scenario.check")}
      </Button>
    </div>
  );
}
