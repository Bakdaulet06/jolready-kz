import type { KeyboardEvent } from "react";
import { CAR_L, CAR_W, type Vec } from "./geometry.ts";

/** Design tokens used inside SVG (CSS classes don't reach SVG fills reliably). */
const INK = "#141414";
const ACCENT = "#F2B705";

type Props = {
  pos: Vec;
  angle: number;
  color: string;
  label: string;
  isPlayer?: boolean;
  badge?: number;
  ariaLabel: string;
  onClick?: () => void;
};

export default function Car({ pos, angle, color, label, isPlayer, badge, ariaLabel, onClick }: Props) {
  const clickable = !!onClick;
  // The player's car is always the accent yellow (design rule 3), whatever the data says.
  const fill = isPlayer ? ACCENT : color;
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
      tabIndex={clickable ? 0 : undefined}
      onClick={onClick}
      onKeyDown={onKeyDown}
      className={clickable ? "cursor-pointer outline-none [&:focus-visible>circle:first-child]:stroke-[#141414]" : undefined}
    >
      {/* Larger invisible hit area so cars are easy to tap on a phone. */}
      <circle r={28} fill="transparent" stroke="transparent" strokeWidth={2} strokeDasharray="4 3" />

      <g transform={`rotate(${angle})`}>
        {isPlayer && (
          <rect
            x={-CAR_W / 2 - 5}
            y={-CAR_L / 2 - 5}
            width={CAR_W + 10}
            height={CAR_L + 10}
            rx={6}
            fill="none"
            stroke={INK}
            strokeWidth={2}
            strokeDasharray="4 3"
          />
        )}
        <rect x={-CAR_W / 2} y={-CAR_L / 2} width={CAR_W} height={CAR_L} rx={4} fill={fill} />
        {/* Windscreen marks the front. */}
        <rect x={-8} y={-CAR_L / 2 + 6} width={16} height={6} rx={1} fill="rgba(255,255,255,.45)" />
      </g>

      <text y={5} textAnchor="middle" fontSize={13} fontWeight={700} fill={fill === ACCENT ? INK : "#FFFFFF"} pointerEvents="none">
        {label}
      </text>

      {badge !== undefined && (
        <g transform="translate(19 -21)" pointerEvents="none">
          <rect x={-9} y={-9} width={18} height={18} rx={4} fill={INK} />
          <text y={4} textAnchor="middle" fontSize={11} fontWeight={700} fill="#FFFFFF">
            {badge}
          </text>
        </g>
      )}
    </g>
  );
}
