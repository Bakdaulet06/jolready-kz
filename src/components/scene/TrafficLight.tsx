import type { LightState } from "../../types.ts";
import type { Vec } from "./geometry.ts";

const LAMPS: { state: LightState; color: string; y: number }[] = [
  { state: "red", color: "#C9423F", y: -8.5 },
  { state: "yellow", color: "#F2B705", y: 0 },
  { state: "green", color: "#2F8F55", y: 8.5 },
];

/** Flat traffic light: ink body, unlit lamps dark grey. */
export default function TrafficLight({ state, pos }: { state: LightState; pos: Vec }) {
  return (
    <g transform={`translate(${pos.x} ${pos.y})`} aria-hidden>
      <rect x={-6} y={-15} width={12} height={30} rx={3} fill="#141414" />
      {LAMPS.map((lamp) => (
        <circle key={lamp.state} cy={lamp.y} r={3.5} fill={lamp.state === state ? lamp.color : "#444444"} />
      ))}
    </g>
  );
}
