import type { SignKind } from "../../types.ts";
import type { Vec } from "./geometry.ts";

const R = 11;

/** Octagon points for the STOP sign. */
const OCTAGON = Array.from({ length: 8 }, (_, i) => {
  const a = (Math.PI / 8) * (2 * i + 1);
  return `${(R * Math.cos(a)).toFixed(2)},${(R * Math.sin(a)).toFixed(2)}`;
}).join(" ");

export default function Sign({ kind, pos }: { kind: SignKind; pos: Vec }) {
  return (
    <g transform={`translate(${pos.x} ${pos.y})`} aria-hidden>
      {kind === "mainRoad" && (
        <>
          <rect x={-9} y={-9} width={18} height={18} transform="rotate(45)" fill="#FFFFFF" stroke="#9CA3AF" strokeWidth={1} />
          <rect x={-6} y={-6} width={12} height={12} transform="rotate(45)" fill="#F2B705" />
        </>
      )}
      {kind === "giveWay" && (
        <>
          <polygon points="-12,-9 12,-9 0,12" fill="#D64545" strokeLinejoin="round" />
          <polygon points="-7,-6 7,-6 0,6" fill="#FFFFFF" />
        </>
      )}
      {kind === "stop" && (
        <>
          <polygon points={OCTAGON} fill="#D64545" stroke="#FFFFFF" strokeWidth={1.5} />
          <text y={3} textAnchor="middle" fontSize={6.5} fontWeight={800} fill="#FFFFFF">
            STOP
          </text>
        </>
      )}
      {kind === "noEntry" && (
        <>
          <circle r={R} fill="#D64545" stroke="#FFFFFF" strokeWidth={1.5} />
          <rect x={-7} y={-2.5} width={14} height={5} fill="#FFFFFF" />
        </>
      )}
    </g>
  );
}
