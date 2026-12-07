import type { Scene, Side } from "../../types.ts";
import { useT } from "../../i18n/useT.ts";
import Car, { type BadgeTone } from "./Car.tsx";
import Sign from "./Sign.tsx";
import TrafficLight from "./TrafficLight.tsx";
import {
  C,
  CROSSWALK_DEPTH,
  CROSSWALK_GAP,
  LANE_W,
  SIZE,
  angleOf,
  approachPoint,
  approaches,
  arrowHead,
  carPosition,
  carRoute,
  heading,
  lanesPerDir,
  laneOffset,
  queueIndexes,
  roadFor,
  roadWidth,
  stopLineDistance,
  type Vec,
} from "./geometry.ts";

const COLORS = {
  ground: "#DDE3E8",
  road: "#4B5563",
  marking: "#F9FAFB",
};

type Props = {
  scene: Scene;
  /** Accessible name for the whole picture (usually the scenario prompt). */
  label: string;
  /** Number badge per car id, e.g. the order the user tapped them in. */
  badges?: Record<string, number>;
  badgeTone?: BadgeTone;
  /** When set, cars become buttons. */
  onCarClick?: (carId: string) => void;
};

const line = (a: Vec, b: Vec) => ({ x1: a.x, y1: a.y, x2: b.x, y2: b.y });

export default function SceneRenderer({ scene, label, badges, badgeTone, onCarClick }: Props) {
  const { t } = useT();
  const sides = approaches(scene);
  const queues = queueIndexes(scene.cars);
  const lightAt = (side: Side) => scene.light?.find((l) => l.at === side);
  const signAt = (side: Side) => scene.signs.filter((s) => s.at === side);
  const crosswalkAt = (side: Side) => scene.crosswalks?.find((c) => c.at === side);
  const far = SIZE; // markings run well past the edge of the picture; the SVG clips them

  return (
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} role="group" aria-label={label} className="block w-full h-auto select-none">
      <rect width={SIZE} height={SIZE} fill={COLORS.ground} />

      {/* Roads */}
      {scene.roads.map((road) => {
        const w = roadWidth(road);
        if (road.dir === "EW") return <rect key={road.id} x={0} y={C - w / 2} width={SIZE} height={w} fill={COLORS.road} />;
        const top = scene.layout === "T" ? C - roadWidth(roadFor(scene, "E")) / 2 : 0;
        return <rect key={road.id} x={C - w / 2} y={top} width={w} height={SIZE - top} fill={COLORS.road} />;
      })}

      {/* Lane markings, drawn per approach so they stop at the junction */}
      {sides.map((side) => {
        const road = roadFor(scene, side);
        const half = roadWidth(road) / 2;
        const lanes = lanesPerDir(road);
        const offsets: { o: number; dashed: boolean; edge?: boolean }[] = [{ o: 0, dashed: false }];
        for (let j = 1; j < lanes; j++) offsets.push({ o: j * LANE_W, dashed: true }, { o: -j * LANE_W, dashed: true });
        offsets.push({ o: half - 3, dashed: false, edge: true }, { o: -(half - 3), dashed: false, edge: true });
        return (
          <g key={`mark-${side}`}>
            {offsets.map(({ o, dashed, edge }) => (
              <line
                key={o}
                {...line(approachPoint(scene, side, 0, o), approachPoint(scene, side, far, o))}
                stroke={COLORS.marking}
                strokeWidth={edge ? 1.5 : 2}
                strokeDasharray={dashed ? "12 10" : undefined}
                opacity={edge ? 0.6 : 0.9}
              />
            ))}
          </g>
        );
      })}

      {/* Crosswalks */}
      {sides.map((side) => {
        const cw = crosswalkAt(side);
        if (!cw) return null;
        const half = roadWidth(roadFor(scene, side)) / 2;
        const stripes: number[] = [];
        for (let o = -half + 6; o <= half - 6; o += 10) stripes.push(o);
        return (
          <g key={`cw-${side}`}>
            {stripes.map((o) => (
              <line
                key={o}
                {...line(approachPoint(scene, side, CROSSWALK_GAP, o), approachPoint(scene, side, CROSSWALK_GAP + CROSSWALK_DEPTH, o))}
                stroke={COLORS.marking}
                strokeWidth={5}
              />
            ))}
          </g>
        );
      })}

      {/* Stop lines where there is a sign, a light or a crosswalk */}
      {sides.map((side) => {
        if (!lightAt(side) && signAt(side).length === 0 && !crosswalkAt(side)) return null;
        const d = stopLineDistance(scene, side) + (crosswalkAt(side) ? 0 : 2);
        const width = lanesPerDir(roadFor(scene, side)) * LANE_W;
        return (
          <line
            key={`stop-${side}`}
            {...line(approachPoint(scene, side, d, 1), approachPoint(scene, side, d, width - 1))}
            stroke={COLORS.marking}
            strokeWidth={4}
          />
        );
      })}

      {/* Intended route of each car */}
      {scene.cars.map((car) => {
        const route = carRoute(scene, car, carPosition(scene, car, queues[car.id]));
        return (
          <g key={`route-${car.id}`} opacity={0.85} pointerEvents="none">
            <path d={route.path} fill="none" stroke={car.color} strokeWidth={3} strokeDasharray="6 5" strokeLinecap="round" />
            <polygon points={arrowHead(route.end, route.endHeading)} fill={car.color} />
          </g>
        );
      })}

      {/* Signs and lights at the roadside, on the driver's right */}
      {sides.map((side) => {
        const half = roadWidth(roadFor(scene, side)) / 2;
        const light = lightAt(side);
        const signBase = stopLineDistance(scene, side) + (light ? 46 : 20);
        return (
          <g key={`side-${side}`}>
            {light && <TrafficLight state={light.state} pos={approachPoint(scene, side, stopLineDistance(scene, side) + 12, half + 13)} />}
            {signAt(side).map((sign, i) => (
              <Sign key={`${sign.kind}-${i}`} kind={sign.kind} pos={approachPoint(scene, side, signBase + i * 28, half + 15)} />
            ))}
          </g>
        );
      })}

      {/* Pedestrians on crosswalks, in front of lane 1 */}
      {sides.map((side) => {
        if (!crosswalkAt(side)?.pedestrian) return null;
        const p = approachPoint(scene, side, CROSSWALK_GAP + CROSSWALK_DEPTH / 2, laneOffset(1));
        return (
          <g key={`ped-${side}`} transform={`translate(${p.x} ${p.y}) rotate(${angleOf(heading(side)) + 90})`} aria-hidden>
            <ellipse rx={10} ry={6} fill="#2563EB" stroke="#FFFFFF" strokeWidth={2} />
            <circle r={5} fill="#FCD9B6" stroke="#1F2933" strokeWidth={1.2} />
          </g>
        );
      })}

      {/* Cars on top */}
      {scene.cars.map((car) => {
        const pos = carPosition(scene, car, queues[car.id]);
        return (
          <Car
            key={car.id}
            pos={pos}
            angle={angleOf(heading(car.from))}
            color={car.color}
            label={car.label}
            isPlayer={car.isPlayer}
            badge={badges?.[car.id]}
            badgeTone={badgeTone}
            ariaLabel={t("scenario.carLabel", { label: car.label })}
            onClick={onCarClick ? () => onCarClick(car.id) : undefined}
          />
        );
      })}
    </svg>
  );
}
