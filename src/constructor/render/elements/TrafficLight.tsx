import type { LightState } from "../../model/scene.ts";
import type { Vec } from "../geometry.ts";
import { CANVAS } from "../palette.ts";

const LAMPS: { state: LightState; color: string; y: number }[] = [
  { state: "red", color: CANVAS.lampRed, y: -16 },
  { state: "yellow", color: CANVAS.lampYellow, y: 0 },
  { state: "green", color: CANVAS.lampGreen, y: 16 },
];

type Props = { state: LightState; arrow?: "left" | "right"; pos: Vec; highlighted?: boolean };

/** Traffic light from the builder design: ink body, three lamps, optional green arrow section beside it. */
export default function TrafficLight({ state, arrow, pos, highlighted }: Props) {
  return (
    <g transform={`translate(${pos.x} ${pos.y})`} aria-hidden>
      {highlighted && <rect x={-17} y={-34} width={34} height={68} rx={8} fill={CANVAS.accentSoft} stroke={CANVAS.accent} strokeWidth={2} opacity={0.9} />}
      <rect x={-11} y={-28} width={22} height={56} rx={4} fill={CANVAS.ink} />
      {LAMPS.map((lamp) => (
        <circle key={lamp.state} cy={lamp.y} r={5} fill={lamp.state === state ? lamp.color : CANVAS.lampOff} />
      ))}
      {arrow && (
        <g transform={`translate(${arrow === "left" ? -24 : 24} 16)`}>
          <rect x={-10} y={-10} width={20} height={20} rx={4} fill={CANVAS.ink} />
          <path
            d={arrow === "left" ? "M5 0 H-4 M0 -4 L-4 0 L0 4" : "M-5 0 H4 M0 -4 L4 0 L0 4"}
            stroke={CANVAS.lampGreen}
            strokeWidth={2}
            fill="none"
          />
        </g>
      )}
    </g>
  );
}
