import type { LightState } from "../../types.ts";
import type { Vec } from "./geometry.ts";
import { SCENE } from "./palette.ts";

const LAMPS: { state: LightState; color: string; y: number }[] = [
  { state: "red", color: SCENE.bad, y: -8.5 },
  { state: "yellow", color: SCENE.yellow, y: 0 },
  { state: "green", color: SCENE.green, y: 8.5 },
];

/** Flat traffic light: ink body, unlit lamps slate. */
export default function TrafficLight({ state, pos }: { state: LightState; pos: Vec }) {
  return (
    <g transform={`translate(${pos.x} ${pos.y})`} aria-hidden>
      <rect x={-6} y={-15} width={12} height={30} rx={3} fill={SCENE.ink} />
      {LAMPS.map((lamp) => (
        <circle key={lamp.state} cy={lamp.y} r={3.5} fill={lamp.state === state ? lamp.color : SCENE.lampOff} />
      ))}
    </g>
  );
}
