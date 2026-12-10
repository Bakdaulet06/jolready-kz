import type { Scene, SceneStrip } from "../../../types.ts";
import { C, angleOf, approachPoint, heading, junctionEdge, stripBand, stripRect, stripSpan } from "../geometry.ts";
import { MONO, SCENE } from "../palette.ts";

const STYLE = {
  brtLane: { fill: SCENE.brt, edge: SCENE.brtLine },
  bikeLane: { fill: SCENE.bike, edge: SCENE.bikeStroke },
  bikePath: { fill: SCENE.bike, edge: SCENE.bikeStroke },
  sidewalk: { fill: SCENE.sidewalk, edge: SCENE.sidewalkStroke },
} as const;

/**
 * One strip along the road (design: BRT lane = dark lane with a solid yellow edge and «A · BRT»;
 * bike lane / path = pale green with a green edge; sidewalk = pale band).
 */
export default function Strip({ scene, strip }: { scene: Scene; strip: SceneStrip }) {
  const style = STYLE[strip.kind];
  const r = stripRect(scene, strip);
  const band = stripBand(scene, strip);
  const span = stripSpan(scene);
  const edge = (across: number) => {
    const a = approachPoint(scene, strip.at, span.from, across);
    const b = approachPoint(scene, strip.at, span.to, across);
    return { x1: a.x, y1: a.y, x2: b.x, y2: b.y };
  };
  const inRoad = strip.kind === "brtLane" || strip.kind === "bikeLane";
  // The label sits near the edge of the picture (clear of waiting vehicles), reading along the road, never upside down.
  const labelAlong = scene.layout === "straight" ? 150 : C - junctionEdge(scene, strip.at) - 22;
  const labelAt = approachPoint(scene, strip.at, labelAlong, (band.from + band.to) / 2);
  const raw = angleOf(heading(strip.at)) - 90;
  const textAngle = raw < -90 ? raw + 180 : raw > 90 ? raw - 180 : raw;
  return (
    <g aria-hidden pointerEvents="none">
      <rect {...r} fill={style.fill} opacity={inRoad && strip.kind === "bikeLane" ? 0.9 : 1} />
      {/* Solid line on the road side; strips beside the road get an outline on both edges. */}
      <line {...edge(band.from)} stroke={style.edge} strokeWidth={2.5} />
      {!inRoad && <line {...edge(band.to)} stroke={style.edge} strokeWidth={1.5} />}
      {strip.kind === "brtLane" && (
        <text
          transform={`translate(${labelAt.x} ${labelAt.y}) rotate(${textAngle})`}
          y={4}
          textAnchor="middle"
          fontSize={11}
          fontFamily={MONO}
          fontWeight={700}
          fill={SCENE.brtLine}
        >
          A · BRT
        </text>
      )}
    </g>
  );
}
