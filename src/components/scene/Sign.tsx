import type { SignKind } from "../../types.ts";
import type { Vec } from "./geometry.ts";
import { MONO, SCENE } from "./palette.ts";

const R = 11;

/** Octagon points for the STOP sign. */
const OCTAGON = Array.from({ length: 8 }, (_, i) => {
  const a = (Math.PI / 8) * (2 * i + 1);
  return `${(R * Math.cos(a)).toFixed(2)},${(R * Math.sin(a)).toFixed(2)}`;
}).join(" ");

/** Flat road signs, drawn like the design's sign tiles. */
export default function Sign({ kind, pos }: { kind: SignKind; pos: Vec }) {
  return (
    <g transform={`translate(${pos.x} ${pos.y})`} aria-hidden>
      {kind === "mainRoad" && (
        <>
          <rect x={-11} y={-11} width={22} height={22} transform="rotate(45)" fill={SCENE.white} stroke={SCENE.ink} strokeWidth={1.5} />
          <rect x={-6} y={-6} width={12} height={12} transform="rotate(45)" fill={SCENE.yellow} stroke={SCENE.ink} strokeWidth={1} />
        </>
      )}
      {kind === "giveWay" && (
        <polygon points="-12,-9 12,-9 0,12" fill={SCENE.white} stroke={SCENE.bad} strokeWidth={3.5} strokeLinejoin="round" />
      )}
      {kind === "stop" && (
        <>
          <polygon points={OCTAGON} fill={SCENE.bad} stroke={SCENE.white} strokeWidth={1} />
          <text y={2.5} textAnchor="middle" fontSize={6} fontFamily={MONO} fontWeight={700} fill={SCENE.white}>
            STOP
          </text>
        </>
      )}
      {kind === "noEntry" && (
        <>
          <circle r={R} fill={SCENE.bad} />
          <rect x={-7} y={-2.5} width={14} height={5} fill={SCENE.white} />
        </>
      )}
    </g>
  );
}
