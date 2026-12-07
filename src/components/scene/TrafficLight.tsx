import type { LightState } from "../../types.ts";
import type { Vec } from "./geometry.ts";

const LAMPS: { state: LightState; color: string; y: number }[] = [
  { state: "red", color: "#EF4444", y: -9 },
  { state: "yellow", color: "#F2B705", y: 0 },
  { state: "green", color: "#22C55E", y: 9 },
];

export default function TrafficLight({ state, pos }: { state: LightState; pos: Vec }) {
  return (
    <g transform={`translate(${pos.x} ${pos.y})`} aria-hidden>
      <rect x={-6.5} y={-15} width={13} height={30} rx={3} fill="#111827" stroke="#FFFFFF" strokeWidth={1} />
      {LAMPS.map((lamp) => (
        <circle key={lamp.state} cy={lamp.y} r={3.6} fill={lamp.state === state ? lamp.color : "#374151"} />
      ))}
    </g>
  );
}
