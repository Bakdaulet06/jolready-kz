import type { SignKind } from "../../types.ts";
import type { Vec } from "./geometry.ts";

const INK = "#141414";
const ACCENT = "#F2B705";
const BAD = "#C9423F";
const R = 11;

/** Octagon points for the STOP sign. */
const OCTAGON = Array.from({ length: 8 }, (_, i) => {
  const a = (Math.PI / 8) * (2 * i + 1);
  return `${(R * Math.cos(a)).toFixed(2)},${(R * Math.sin(a)).toFixed(2)}`;
}).join(" ");

/** Flat road signs in the design's palette. */
export default function Sign({ kind, pos }: { kind: SignKind; pos: Vec }) {
  return (
    <g transform={`translate(${pos.x} ${pos.y})`} aria-hidden>
      {kind === "mainRoad" && (
        <>
          <rect x={-11} y={-11} width={22} height={22} transform="rotate(45)" fill="#FFFFFF" stroke={INK} strokeWidth={1.5} />
          <rect x={-6} y={-6} width={12} height={12} transform="rotate(45)" fill={ACCENT} />
        </>
      )}
      {kind === "giveWay" && (
        <polygon points="-12,-9 12,-9 0,12" fill="#FFFFFF" stroke={BAD} strokeWidth={3.5} strokeLinejoin="round" />
      )}
      {kind === "stop" && (
        <>
          <polygon points={OCTAGON} fill={BAD} />
          <text y={2.5} textAnchor="middle" fontSize={6.5} fontWeight={700} fill="#FFFFFF">
            STOP
          </text>
        </>
      )}
      {kind === "noEntry" && (
        <>
          <circle r={R} fill={BAD} />
          <rect x={-7} y={-2.5} width={14} height={5} fill="#FFFFFF" />
        </>
      )}
    </g>
  );
}
