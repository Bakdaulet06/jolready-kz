import type { KeyboardEvent } from "react";
import type { ScooterZoneId } from "../../types.ts";
import type { ZoneCheck } from "../../logic/scooters.ts";
import { HOTSPOT, MONO, SCENE } from "../scene/palette.ts";

const W = 760;
/** Band height per zone (design tpl-almaty-scooters-task). */
const HEIGHT: Record<ScooterZoneId, number> = { sidewalk: 64, bikePath: 58, bikeLane: 54, roadRightEdge: 104 };
const LOOK: Record<ScooterZoneId, { fill: string; stroke: string; text: string }> = {
  sidewalk: { fill: SCENE.sidewalk, stroke: SCENE.sidewalkStroke, text: SCENE.ink },
  bikePath: { fill: SCENE.bike, stroke: SCENE.bikeStroke, text: SCENE.ink },
  bikeLane: { fill: SCENE.bike, stroke: SCENE.bikeStroke, text: SCENE.ink },
  roadRightEdge: { fill: SCENE.road, stroke: SCENE.ink, text: SCENE.white },
};

type Props = {
  zones: ScooterZoneId[];
  picked: ScooterZoneId[];
  /** After «Проверить»: each zone coloured allowed / not allowed. */
  checked?: ZoneCheck[];
  label: string;
  nameOf: (id: ScooterZoneId) => string;
  verdictOf: (allowed: boolean) => string;
  pickedLabel: string;
  onToggle?: (id: ScooterZoneId) => void;
};

/** Street cross-section with tappable zones. Before checking, zones keep their real colours; picked ones get the accent frame. */
export default function StreetZones({ zones, picked, checked, label, nameOf, verdictOf, pickedLabel, onToggle }: Props) {
  const bands = zones.map((id, i) => ({ id, y: zones.slice(0, i).reduce((s, z) => s + HEIGHT[z], 0), h: HEIGHT[id] }));
  const total = zones.reduce((s, z) => s + HEIGHT[z], 0);
  const key = (id: ScooterZoneId) => (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onToggle?.(id);
    }
  };

  return (
    <svg viewBox={`0 0 ${W} ${total}`} className="w-full h-auto block select-none" role="group" aria-label={label}>
      {bands.map(({ id, y: top, h }, i) => {
        const look = LOOK[id];
        const res = checked?.find((c) => c.id === id);
        const on = picked.includes(id);
        const fill = res ? (res.allowed ? SCENE.bike : SCENE.badFill) : look.fill;
        const stroke = res ? (res.allowed ? SCENE.ok : SCENE.bad) : look.stroke;
        const text = res ? SCENE.ink : look.text;
        const caption = `${i + 1}. ${nameOf(id)}${res ? ` — ${verdictOf(res.allowed)}` : ""}`;
        return (
          <g
            key={id}
            role={onToggle ? "button" : undefined}
            tabIndex={onToggle ? 0 : undefined}
            aria-pressed={onToggle ? on : undefined}
            aria-label={caption}
            onClick={onToggle ? () => onToggle(id) : undefined}
            onKeyDown={onToggle ? key(id) : undefined}
            className={onToggle ? "cursor-pointer focus:outline-none [&:focus-visible>rect:first-child]:stroke-[4]" : undefined}
          >
            <rect x={1} y={top + 1} width={W - 2} height={h - 2} fill={fill} stroke={stroke} strokeWidth={2} />
            {id === "roadRightEdge" && !res && (
              <line x1={0} y1={top + h / 2 + 14} x2={W} y2={top + h / 2 + 14} stroke={SCENE.marking} strokeWidth={2} strokeDasharray="12 8" />
            )}
            <text x={24} y={top + (id === "roadRightEdge" ? 30 : h / 2 + 5)} fontFamily="Onest, sans-serif" fontWeight={700} fontSize={15} fill={text}>
              {caption}
            </text>
            {on && (
              <>
                {/* Picked: accent frame + mark on the right (also shown after checking, so the user sees what they chose). */}
                <rect x={4} y={top + 4} width={W - 8} height={h - 8} fill="none" stroke={HOTSPOT.other} strokeWidth={4} rx={3} />
                <g transform={`translate(${W - 150}, ${top + h / 2 - 13})`}>
                  <rect width={130} height={26} rx={4} fill={HOTSPOT.otherHalo} stroke={HOTSPOT.other} strokeWidth={2} />
                  <text x={65} y={17.5} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={12} fill={HOTSPOT.other}>
                    ✓ {pickedLabel}
                  </text>
                </g>
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}
