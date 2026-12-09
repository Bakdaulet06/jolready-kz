import type { KeyboardEvent } from "react";
import { useT } from "../../../i18n/useT.ts";
import type { Vehicle } from "../../model/scene.ts";
import { CAR_L, CAR_W, vehicleAngle, vehiclePosition, type Vec } from "../geometry.ts";
import { CANVAS, MONO } from "../palette.ts";
import type { ElementProps } from "../types.ts";

/** Registry renderer for `car` and `emergency`. */
export function VehicleElement({ p, g, pose, selected, highlighted, badge, onSelect }: ElementProps<Vehicle>) {
  const { t } = useT();
  const tone = p.kind === "emergency" ? "emergency" : p.isMe ? "me" : "car";
  const key = p.kind === "emergency" ? "builder.canvas.emergency" : p.isMe ? "builder.canvas.me" : "builder.canvas.car";
  return (
    <CarBody
      pos={pose?.pos ?? vehiclePosition(g, p)}
      angle={pose?.angle ?? vehicleAngle(p)}
      label={p.label}
      tone={tone}
      siren={p.kind === "emergency" && p.siren}
      selected={selected}
      highlighted={highlighted}
      badge={badge}
      ariaLabel={t(key, { label: p.label })}
      onClick={onSelect}
    />
  );
}

export type CarBodyProps = {
  pos: Vec;
  angle: number;
  label: string;
  tone: "car" | "me" | "emergency";
  /** Emergency only: the light bar is lit. */
  siren?: boolean;
  selected?: boolean;
  /** Calm highlight from validation (dashed accent frame). */
  highlighted?: boolean;
  /** Order number in the corner (result / quiz). */
  badge?: number;
  ariaLabel: string;
  onClick?: () => void;
};

const FILL = { car: CANVAS.car, me: CANVAS.me, emergency: CANVAS.emergency } as const;

/** Flat vehicle from the builder design: 36 × 52 body, ink outline, mono letter. Selected = thick accent outline. */
export default function CarBody({ pos, angle, label, tone, siren, selected, highlighted, badge, ariaLabel, onClick }: CarBodyProps) {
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
      className={clickable ? "cursor-pointer outline-none [&:focus-visible_.car-body]:stroke-[#B45309]" : undefined}
    >
      <g transform={`rotate(${angle})`}>
        {highlighted && (
          <rect
            x={-CAR_W / 2 - 7}
            y={-CAR_L / 2 - 7}
            width={CAR_W + 14}
            height={CAR_L + 14}
            rx={9}
            fill={CANVAS.accentSoft}
            fillOpacity={0.6}
            stroke={CANVAS.accent}
            strokeWidth={2}
            strokeDasharray="5 4"
          />
        )}
        <rect
          className="car-body"
          x={-CAR_W / 2}
          y={-CAR_L / 2}
          width={CAR_W}
          height={CAR_L}
          rx={5}
          fill={FILL[tone]}
          stroke={selected ? CANVAS.accent : CANVAS.ink}
          strokeWidth={selected ? 3 : 1.8}
        />
        {tone === "emergency" && (
          // Light bar across the roof, towards the front.
          <g>
            <rect x={-12} y={-CAR_L / 2 + 8} width={12} height={6} rx={1.5} fill={siren ? CANVAS.sirenRed : CANVAS.sirenOff} />
            <rect x={0} y={-CAR_L / 2 + 8} width={12} height={6} rx={1.5} fill={siren ? CANVAS.sirenBlue : CANVAS.sirenOff} />
          </g>
        )}
      </g>
      <text y={5} textAnchor="middle" fontSize={14} fontFamily={MONO} fontWeight={700} fill={CANVAS.ink} pointerEvents="none">
        {label}
      </text>
      {badge !== undefined && (
        <g transform="translate(20 -26)" pointerEvents="none">
          <rect x={-11} y={-11} width={22} height={22} rx={4} fill={CANVAS.ink} />
          <text y={5} textAnchor="middle" fontSize={13} fontFamily={MONO} fontWeight={700} fill={CANVAS.white}>
            {badge}
          </text>
        </g>
      )}
    </g>
  );
}
