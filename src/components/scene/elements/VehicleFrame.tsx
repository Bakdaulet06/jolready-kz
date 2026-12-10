import type { KeyboardEvent, ReactNode } from "react";
import { MONO, SCENE } from "../palette.ts";
import type { Vec } from "../geometry.ts";

/** Props every vehicle body takes (lesson Car, BusBody, ScooterBody), so renderers can swap them by kind. */
export type VehicleBodyProps = {
  pos: Vec;
  angle: number;
  label: string;
  isPlayer?: boolean;
  /** "alert" = the violator after the answer (red outline, pale red body). */
  tone?: "alert";
  badge?: number;
  ariaLabel: string;
  onClick?: () => void;
  /** Size override (the constructor draws vehicles larger than lessons). */
  scale?: number;
};

/**
 * Shared wrapper for the new vehicle bodies: position, tap/keyboard handling, hit area, the label (upright)
 * and the order badge. `children` is the body drawn pointing north, centred on 0,0.
 */
export default function VehicleFrame({
  pos,
  angle,
  label,
  badge,
  ariaLabel,
  onClick,
  scale = 1,
  hitRadius,
  labelSize = 11,
  labelColor = SCENE.ink,
  children,
}: VehicleBodyProps & { hitRadius: number; labelSize?: number; labelColor?: string; children: ReactNode }) {
  const clickable = !!onClick;
  const onKeyDown = (e: KeyboardEvent) => {
    if (clickable && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      onClick();
    }
  };
  return (
    <g
      transform={`translate(${pos.x} ${pos.y}) scale(${scale})`}
      role={clickable ? "button" : "img"}
      aria-label={ariaLabel}
      tabIndex={clickable ? 0 : undefined}
      onClick={onClick}
      onKeyDown={onKeyDown}
      className={clickable ? "cursor-pointer outline-none [&:focus-visible>circle:first-child]:stroke-[#0F172A]" : undefined}
    >
      <circle r={hitRadius} fill="transparent" stroke="transparent" strokeWidth={2} strokeDasharray="4 3" />
      <g transform={`rotate(${angle})`}>{children}</g>
      {label && (
        <text y={labelSize / 2 - 1} textAnchor="middle" fontSize={labelSize} fontFamily={MONO} fontWeight={700} fill={labelColor} pointerEvents="none">
          {label}
        </text>
      )}
      {badge !== undefined && (
        <g transform={`translate(${hitRadius * 0.7} ${-hitRadius * 0.75})`} pointerEvents="none">
          <rect x={-9} y={-9} width={18} height={18} rx={4} fill={SCENE.ink} />
          <text y={4} textAnchor="middle" fontSize={11} fontFamily={MONO} fontWeight={700} fill={SCENE.white}>
            {badge}
          </text>
        </g>
      )}
    </g>
  );
}
