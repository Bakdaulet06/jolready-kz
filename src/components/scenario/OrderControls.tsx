import { useT } from "../../i18n/useT.ts";
import Button from "../ui/Button.tsx";

type Props = {
  slots: number;
  pickedLabels: string[];
  onUndo: () => void;
  onCheck: () => void;
};

/** "order" scenarios: the tapped sequence as boxes, then Отменить / Проверить. */
export default function OrderControls({ slots, pickedLabels, onUndo, onCheck }: Props) {
  const { t } = useT();
  return (
    <div className="p-4 rounded border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-3">
      <span className="font-label text-label-sm text-light-on-surface">{t("scenario.yourOrder")}</span>
      <div className="flex flex-wrap items-center gap-2" aria-live="polite">
        {Array.from({ length: slots }, (_, i) => (
          <span key={i} className="flex items-center gap-2">
            {i > 0 && <span className="font-body text-body-md text-light-on-surface-variant" aria-hidden="true">→</span>}
            <span
              className={`w-9 h-9 grid place-items-center rounded border font-mono text-label-lg ${
                pickedLabels[i]
                  ? "bg-light-on-surface border-light-on-surface text-light-surface-container-lowest"
                  : "bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface-variant"
              }`}
            >
              {pickedLabels[i] ?? i + 1}
            </span>
          </span>
        ))}
      </div>
      <div className="grid grid-cols-[auto_1fr] gap-2 pt-1">
        <Button variant="secondary" size="md" onClick={onUndo} disabled={pickedLabels.length === 0}>
          {t("scenario.undo")}
        </Button>
        <Button size="md" onClick={onCheck} disabled={pickedLabels.length < slots}>
          {t("scenario.check")}
        </Button>
      </div>
    </div>
  );
}
