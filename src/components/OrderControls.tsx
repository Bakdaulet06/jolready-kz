import { useT } from "../i18n/useT.ts";
import Button from "./LegacyButton.tsx";

type Props = {
  slots: number;
  pickedLabels: string[];
  onUndo: () => void;
  onCheck: () => void;
};

/** "order" scenarios: the tapped sequence as boxes, then Отменить / Проверить (design screen 4). */
export default function OrderControls({ slots, pickedLabels, onUndo, onCheck }: Props) {
  const { t } = useT();
  return (
    <>
      <p className="label">{t("scenario.yourOrder")}</p>
      <div className="flex gap-2 mt-2.5 mb-[18px]" aria-live="polite">
        {Array.from({ length: slots }, (_, i) => (
          <span
            key={i}
            className={`w-[34px] h-[34px] grid place-items-center rounded-[6px] font-bold border ${
              pickedLabels[i] ? "bg-ink text-white border-ink" : "border-line"
            }`}
          >
            {pickedLabels[i] ?? ""}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-[auto_1fr] gap-2">
        <Button variant="line" onClick={onUndo} disabled={pickedLabels.length === 0}>
          {t("scenario.undo")}
        </Button>
        <Button variant="accent" onClick={onCheck} disabled={pickedLabels.length < slots}>
          {t("scenario.check")}
        </Button>
      </div>
    </>
  );
}
