import type { Approach } from "../../model/scene.ts";
import { CROSSWALK_DEPTH, CROSSWALK_FROM, sidePoint, type CanvasGeometry } from "../geometry.ts";
import { CANVAS } from "../palette.ts";

/** Zebra across the whole arm on `side` (both directions), just outside the junction. */
export default function Crosswalk({ g, side }: { g: CanvasGeometry; side: Approach }) {
  const from = -g.outHalf[side] + 4;
  const to = g.inHalf[side] - 4;
  const blocks: number[] = [];
  for (let o = from + 4; o + 10 <= to; o += 18) blocks.push(o);
  return (
    <g fill={CANVAS.white} opacity={0.85} aria-hidden>
      {blocks.map((o) => {
        const a = sidePoint(g, side, CROSSWALK_FROM, o);
        const b = sidePoint(g, side, CROSSWALK_FROM + CROSSWALK_DEPTH, o + 10);
        return <rect key={o} x={Math.min(a.x, b.x)} y={Math.min(a.y, b.y)} width={Math.abs(a.x - b.x)} height={Math.abs(a.y - b.y)} rx={1} />;
      })}
    </g>
  );
}
