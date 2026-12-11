import type { Approach, SignKind } from "../../model/scene.ts";
import type { Vec } from "../geometry.ts";
import { CANVAS, MONO } from "../palette.ts";

const OCTAGON = Array.from({ length: 8 }, (_, i) => {
  const a = (Math.PI / 8) * (2 * i + 1);
  return `${(13 * Math.cos(a)).toFixed(2)},${(13 * Math.sin(a)).toFixed(2)}`;
}).join(" ");

const DIR: Record<Approach, Vec> = { N: { x: 0, y: -1 }, S: { x: 0, y: 1 }, W: { x: -1, y: 0 }, E: { x: 1, y: 0 } };

type Props = {
  kind: SignKind;
  pos: Vec;
  /** Plate 7.13 under a main-road sign: all roads of the junction, the main road drawn thick. Map orientation (N up). */
  plate?: { roads: Approach[]; main: Approach[]; offset: Vec };
  highlighted?: boolean;
};

/** Priority signs from the builder design: 2.1 yellow diamond, 2.4 red-edged triangle, 2.5 STOP octagon. */
export default function Sign({ kind, pos, plate, highlighted }: Props) {
  return (
    <g transform={`translate(${pos.x} ${pos.y})`} aria-hidden>
      {highlighted && <circle r={20} fill={CANVAS.accentSoft} stroke={CANVAS.accent} strokeWidth={2} opacity={0.9} />}
      {kind === "main" && (
        <>
          <polygon points="0,-14 14,0 0,14 -14,0" fill={CANVAS.accentSoft} stroke={CANVAS.ink} strokeWidth={1.5} />
          <polygon points="0,-9 9,0 0,9 -9,0" fill={CANVAS.accent} />
        </>
      )}
      {kind === "yield" && <polygon points="0,12 -12,-10 12,-10" fill={CANVAS.white} stroke={CANVAS.signRed} strokeWidth={2.5} strokeLinejoin="round" />}
      {kind === "stop" && (
        <>
          <polygon points={OCTAGON} fill={CANVAS.signRed} stroke={CANVAS.white} strokeWidth={1} />
          <text y={2.5} textAnchor="middle" fontSize={7} fontFamily={MONO} fontWeight={700} fill={CANVAS.white}>
            STOP
          </text>
        </>
      )}
      {plate && (
        <g transform={`translate(${plate.offset.x} ${plate.offset.y})`}>
          <rect x={-12} y={-12} width={24} height={24} rx={3} fill={CANVAS.white} stroke={CANVAS.ink} strokeWidth={1.2} />
          {plate.roads.map((a) => (
            <line
              key={a}
              x1={0}
              y1={0}
              x2={DIR[a].x * 9}
              y2={DIR[a].y * 9}
              stroke={CANVAS.ink}
              strokeWidth={plate.main.includes(a) ? 3 : 1.2}
              strokeLinecap="round"
            />
          ))}
        </g>
      )}
    </g>
  );
}
