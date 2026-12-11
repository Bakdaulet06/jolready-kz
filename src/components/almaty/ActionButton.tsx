import type { MouseEvent } from "react";
import type { Action } from "../../types.ts";
import Icon from "../ui/Icon.tsx";

/** Material Symbols per action. brake / yield / changeLane / proceed are the design's; stop and wait are picked to match. */
const ACTION_ICON: Record<Action, string> = {
  brake: "pan_tool",
  yield: "front_hand",
  changeLane: "swap_horiz",
  proceed: "arrow_forward",
  stop: "block",
  wait: "hourglass_empty",
};

type Props = { action: Action; title: string; hint?: string; disabled?: boolean; onClick: (e: MouseEvent<HTMLButtonElement>) => void };

/** Big action button of the timed situation (design tpl-almaty-situation, data-component-id="action-btn"). */
export default function ActionButton({ action, title, hint, disabled, onClick }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="p-3 md:p-4 rounded border border-light-outline-variant bg-light-surface-container-lowest hover:bg-warning-container hover:border-warning text-left flex items-center gap-2 md:gap-3 transition-colors duration-state-change disabled:opacity-60 disabled:hover:bg-light-surface-container-lowest disabled:hover:border-light-outline-variant"
    >
      {/* Phone (design tpl-almaty-mobile): compact 2×2 — small icon, label only. */}
      <span className="w-8 h-8 md:w-10 md:h-10 rounded bg-light-surface-container-low flex items-center justify-center shrink-0">
        <Icon name={ACTION_ICON[action]} size={20} className="text-light-on-surface" />
      </span>
      <span className="flex flex-col min-w-0">
        <span className="font-headline text-label-lg md:text-title-md text-light-on-surface">{title}</span>
        {hint && <span className="hidden md:block font-body text-body-sm text-light-on-surface-variant">{hint}</span>}
      </span>
    </button>
  );
}
