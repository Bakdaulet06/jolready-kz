import type { KeyboardEvent } from "react";
import { CAR_L, CAR_W, type Vec } from "./geometry.ts";

export type BadgeTone = "pending" | "ok" | "bad";

const BADGE_FILL: Record<BadgeTone, string> = {
  pending: "#F2B705",
  ok: "#2E9E5B",
  bad: "#D64545",
};

type Props = {
  pos: Vec;
  angle: number;
  color: string;
  label: string;
  isPlayer?: boolean;
  badge?: number;
  badgeTone?: BadgeTone;
  ariaLabel: string;
  onClick?: () => void;
};

export default function Car({ pos, angle, color, label, isPlayer, badge, badgeTone = "pending", ariaLabel, onClick }: Props) {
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
      tabIndex={clickable ? 0 : undefined}
      onClick={onClick}
      onKeyDown={onKeyDown}
      className={clickable ? "cursor-pointer outline-none [&:focus-visible>circle:first-child]:stroke-road" : undefined}
    >
      {/* Larger invisible hit area so cars are easy to tap on a phone. */}
      <circle r={26} fill="transparent" stroke="transparent" strokeWidth={3} />

      <g transform={`rotate(${angle})`}>
        {isPlayer && (
          <rect
            x={-CAR_W / 2 - 4}
            y={-CAR_L / 2 - 4}
            width={CAR_W + 8}
            height={CAR_L + 8}
            rx={7}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={2.5}
            strokeDasharray="5 3"
          />
        )}
        <rect x={-CAR_W / 2} y={-CAR_L / 2} width={CAR_W} height={CAR_L} rx={5} fill={color} stroke="#111827" strokeWidth={1.5} />
        {/* Windscreen marks the front of the car. */}
        <rect x={-CAR_W / 2 + 3} y={-CAR_L / 2 + 6} width={CAR_W - 6} height={7} rx={2} fill="#1F2933" opacity={0.75} />
      </g>

      {/* Label stays upright at the car's centre, with a white halo so it reads on any car colour. */}
      <text
        y={4}
        textAnchor="middle"
        fontSize={12}
        fontWeight={800}
        fill="#111827"
        stroke="#FFFFFF"
        strokeWidth={3}
        paintOrder="stroke"
        pointerEvents="none"
      >
        {label}
      </text>

      {badge !== undefined && (
        <g transform="translate(14 -16)" pointerEvents="none">
          <circle r={10} fill={BADGE_FILL[badgeTone]} stroke="#FFFFFF" strokeWidth={2} />
          <text y={4} textAnchor="middle" fontSize={12} fontWeight={800} fill={badgeTone === "pending" ? "#1F2933" : "#FFFFFF"}>
            {badge}
          </text>
        </g>
      )}
    </g>
  );
}
