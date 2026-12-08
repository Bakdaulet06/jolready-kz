import type { KeyboardEvent } from "react";
import { CAR_L, CAR_W, type Vec } from "./geometry.ts";
import { MONO, SCENE } from "./palette.ts";

type Props = {
  pos: Vec;
  angle: number;
  label: string;
  isPlayer?: boolean;
  /** "alert" = the violator after the answer (red outline, pale red body). */
  tone?: "alert";
  badge?: number;
  ariaLabel: string;
  onClick?: () => void;
};

/** Flat car from the design: white body, ink outline, mono letter. The player's car is always yellow. */
export default function Car({ pos, angle, label, isPlayer, tone, badge, ariaLabel, onClick }: Props) {
  const clickable = !!onClick;
  const fill = tone === "alert" ? SCENE.badFill : isPlayer ? SCENE.player : SCENE.car;
  const stroke = tone === "alert" ? SCENE.bad : isPlayer ? SCENE.playerStroke : SCENE.ink;
  const text = isPlayer && tone !== "alert" ? SCENE.playerText : SCENE.ink;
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
      className={clickable ? "cursor-pointer outline-none [&:focus-visible>circle:first-child]:stroke-[#0F172A]" : undefined}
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
            stroke={SCENE.ink}
            strokeWidth={1.5}
            strokeDasharray="4 3"
          />
        )}
        <rect x={-CAR_W / 2} y={-CAR_L / 2} width={CAR_W} height={CAR_L} rx={4} fill={fill} stroke={stroke} strokeWidth={2} />
        {/* Windscreen marks the front. */}
        <rect x={-8} y={-CAR_L / 2 + 5} width={16} height={5} rx={1} fill={isPlayer ? SCENE.playerStroke : SCENE.windscreen} opacity={0.6} />
      </g>

      <text y={5} textAnchor="middle" fontSize={13} fontFamily={MONO} fontWeight={700} fill={text} pointerEvents="none">
        {label}
      </text>

      {badge !== undefined && (
        <g transform="translate(19 -21)" pointerEvents="none">
          <rect x={-9} y={-9} width={18} height={18} rx={4} fill={SCENE.ink} />
          <text y={4} textAnchor="middle" fontSize={11} fontFamily={MONO} fontWeight={700} fill={SCENE.white}>
            {badge}
          </text>
        </g>
      )}
    </g>
  );
}
