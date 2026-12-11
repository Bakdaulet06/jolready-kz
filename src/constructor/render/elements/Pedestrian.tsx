import type { KeyboardEvent } from "react";
import { useT } from "../../../i18n/useT.ts";
import type { Pedestrian } from "../../model/scene.ts";
import { pedestrianPosition, type Vec } from "../geometry.ts";
import { CANVAS } from "../palette.ts";
import type { ElementProps } from "../types.ts";

/** Registry renderer for `pedestrian`. */
export function PedestrianElement({ p, g, pose, selected, highlighted, badge, onSelect }: ElementProps<Pedestrian>) {
  const { t } = useT();
  return (
    <PedestrianToken
      pos={pose?.pos ?? pedestrianPosition(g, p)}
      selected={selected}
      highlighted={highlighted}
      badge={badge}
      ariaLabel={t("builder.canvas.pedestrian")}
      onClick={onSelect}
    />
  );
}

type Props = {
  pos: Vec;
  selected?: boolean;
  highlighted?: boolean;
  badge?: number;
  ariaLabel: string;
  onClick?: () => void;
};

/** Pedestrian token from the builder design: white disc, ink outline, head and legs. */
export default function PedestrianToken({ pos, selected, highlighted, badge, ariaLabel, onClick }: Props) {
  const clickable = !!onClick;
  const onKeyDown = (e: KeyboardEvent) => {
    if (clickable && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      onClick();
    }
  };
  return (
    <g
      transform={`translate(${pos.x} ${pos.y})`}
      role={clickable ? "button" : "img"}
      aria-label={ariaLabel}
      aria-pressed={clickable ? !!selected : undefined}
      tabIndex={clickable ? 0 : undefined}
      onClick={onClick}
      onKeyDown={onKeyDown}
      className={clickable ? "cursor-pointer outline-none [&:focus-visible_.ped-body]:stroke-[#B45309]" : undefined}
    >
      {highlighted && <circle r={17} fill={CANVAS.accentSoft} fillOpacity={0.6} stroke={CANVAS.accent} strokeWidth={2} strokeDasharray="5 4" />}
      <circle className="ped-body" r={10} fill={CANVAS.white} stroke={selected ? CANVAS.accent : CANVAS.ink} strokeWidth={selected ? 3 : 1.5} />
      <circle cy={-3} r={2.2} fill={CANVAS.ink} />
      <path d="M -3 5 L 0 0 L 3 5" stroke={CANVAS.ink} strokeWidth={1.5} fill="none" />
      {badge !== undefined && (
        <g transform="translate(14 -14)" pointerEvents="none">
          <rect x={-9} y={-9} width={18} height={18} rx={4} fill={CANVAS.ink} />
          <text y={4} textAnchor="middle" fontSize={11} fontFamily="JetBrains Mono, monospace" fontWeight={700} fill={CANVAS.white}>
            {badge}
          </text>
        </g>
      )}
    </g>
  );
}
