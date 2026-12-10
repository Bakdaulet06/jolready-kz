import { motion } from "framer-motion";
import type { Scene, Side } from "../../types.ts";
import { useT } from "../../i18n/useT.ts";
import Sign from "./Sign.tsx";
import TrafficLight from "./TrafficLight.tsx";
import Courtyard from "./elements/Courtyard.tsx";
import Strip from "./elements/Strip.tsx";
import { vehicleKind } from "./elements/registry.ts";
import {
  C,
  CROSSWALK_DEPTH,
  CROSSWALK_GAP,
  SIZE,
  angleOf,
  approachPoint,
  approaches,
  closedSide,
  carRoute,
  heading,
  laneOffset,
  laneStrip,
  laneWidth,
  lanesPerDir,
  roadFor,
  roadWidth,
  stopDistance,
  waitingPoses,
  type Vec,
} from "./geometry.ts";
import type { Pose } from "./motion.ts";
import { SCENE } from "./palette.ts";

const COLORS = SCENE;

/** Routes stay hidden until the user has answered. "alert" = the violator's path, in red. */
export type RouteMode = "hidden" | "ok" | "bad" | "alert";

/** Lane picking for "lane" scenarios. Lane ids map left to right onto lanes 1, 2, 3… of the player's direction. */
export type LaneSelect = {
  selectedId?: string;
  /** After answering: the right lane, outlined in green. */
  correctId?: string;
  result?: "ok" | "bad";
  onSelect?: (laneId: string) => void;
};

type Props = {
  scene: Scene;
  /** Accessible name for the whole picture (usually the scenario prompt). Empty = decorative. */
  label: string;
  /** Number badge per car id, e.g. the order the user tapped them in. */
  badges?: Record<string, number>;
  routes?: RouteMode;
  /** When set, cars become buttons. */
  onCarClick?: (carId: string) => void;
  /** When set (and the scene has lanes), lane strips are drawn and can be picked. */
  laneSelect?: LaneSelect;
  /** Animation frame: where each car is now. Cars without a pose stay in their waiting spot. */
  poses?: Record<string, Pose>;
  /** One red/green flash over the picture (after the animation). */
  flash?: "ok" | "bad";
  /** Only draw these cars' routes (default: all). */
  routeCars?: string[];
  /** Cars drawn in the alert style (the violator after the answer). */
  alertCars?: string[];
};

const line = (a: Vec, b: Vec) => ({ x1: a.x, y1: a.y, x2: b.x, y2: b.y });

export default function SceneRenderer({ scene, label, badges, routes = "hidden", onCarClick, laneSelect, poses, flash, routeCars, alertCars }: Props) {
  const { t, pick } = useT();
  const player = scene.cars.find((c) => c.isPlayer);
  const sides = approaches(scene);
  const waiting = waitingPoses(scene);
  const lightAt = (side: Side) => scene.light?.find((l) => l.at === side);
  const signsAt = (side: Side) => scene.signs.filter((s) => s.at === side);
  const crosswalkAt = (side: Side) => scene.crosswalks?.find((c) => c.at === side);
  const far = SIZE; // markings run past the edge of the picture; the SVG clips them

  return (
    <svg
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      role={label ? "group" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      className="block w-full h-auto select-none"
    >
      <rect width={SIZE} height={SIZE} fill={COLORS.ground} />

      {/* Roads */}
      {scene.roads.map((road) => {
        const w = roadWidth(road);
        // T junction: the road that meets the closed side stops at the far edge of the through road.
        const closed = closedSide(scene);
        if (road.dir === "EW") {
          const half = roadWidth(roadFor(scene, "N")) / 2;
          const x0 = closed === "W" ? C - half : 0;
          const x1 = closed === "E" ? C + half : SIZE;
          return <rect key={road.id} x={x0} y={C - w / 2} width={x1 - x0} height={w} fill={COLORS.road} />;
        }
        const half = roadWidth(roadFor(scene, "E")) / 2;
        const y0 = closed === "N" ? C - half : 0;
        const y1 = closed === "S" ? C + half : SIZE;
        return <rect key={road.id} x={C - w / 2} y={y0} width={w} height={y1 - y0} fill={COLORS.road} />;
      })}

      {/* Dashed lane lines, per approach, stopping short of the junction.
          A straight road has no junction: draw it once, edge to edge, so the dashes don't jump in the middle. */}
      {(scene.layout === "straight" ? sides.slice(0, 1) : sides).map((side) => {
        const road = roadFor(scene, side);
        const lw = laneWidth(road);
        const offsets = [0];
        for (let j = 1; j < lanesPerDir(road); j++) offsets.push(j * lw, -j * lw);
        const start = scene.layout === "straight" ? -far : 16;
        return (
          <g key={`mark-${side}`} stroke={COLORS.marking} strokeWidth={2} strokeDasharray="14 10" opacity={0.9}>
            {offsets.map((o) => (
              <line key={o} {...line(approachPoint(scene, side, start, o), approachPoint(scene, side, far, o))} />
            ))}
          </g>
        );
      })}

      {/* Strips along the road (BRT / bike lane / bike path / sidewalk), then courtyard driveways across them */}
      {scene.strips?.map((strip, i) => <Strip key={`strip-${i}`} scene={scene} strip={strip} />)}
      {scene.courtyards?.map((cy) => <Courtyard key={`yard-${cy.id}`} scene={scene} cy={cy} />)}

      {/* Crosswalks as white blocks */}
      {sides.map((side) => {
        if (!crosswalkAt(side)) return null;
        const half = roadWidth(roadFor(scene, side)) / 2;
        const blocks: number[] = [];
        for (let o = -half + 7; o + 9 <= half; o += 19) blocks.push(o);
        return (
          <g key={`cw-${side}`} fill={COLORS.marking} opacity={0.9}>
            {blocks.map((o) => {
              const a = approachPoint(scene, side, CROSSWALK_GAP, o);
              const b = approachPoint(scene, side, CROSSWALK_GAP + CROSSWALK_DEPTH, o + 9);
              return (
                <rect
                  key={o}
                  x={Math.min(a.x, b.x)}
                  y={Math.min(a.y, b.y)}
                  width={Math.abs(a.x - b.x)}
                  height={Math.abs(a.y - b.y)}
                />
              );
            })}
          </g>
        );
      })}

      {/* Selectable lanes ("lane" scenarios) */}
      {laneSelect &&
        player &&
        scene.lanes?.map((lane, i) => {
          const r = laneStrip(scene, player, i + 1);
          const selected = laneSelect.selectedId === lane.id;
          // Chosen lane: yellow while picking, then green or red. Idle lanes only show on hover.
          const tint =
            selected && laneSelect.result === "ok"
              ? { fill: COLORS.ok, fillOpacity: 0.5 }
              : selected && laneSelect.result === "bad"
                ? { fill: COLORS.bad, fillOpacity: 0.5 }
                : selected
                  ? { fill: COLORS.yellow, fillOpacity: 0.55 }
                  : undefined;
          const select = laneSelect.onSelect;
          const idle = select ? "fill-white/10 hover:fill-white/25" : "fill-transparent";
          return (
            <g key={`lane-${lane.id}`}>
              <rect
                {...r}
                rx={4}
                {...tint}
                className={`${tint ? "" : idle} ${select ? "cursor-pointer outline-none focus-visible:stroke-white" : ""}`}
                strokeWidth={2}
                role={select ? "button" : undefined}
                aria-label={select ? pick(lane.label) : undefined}
                aria-pressed={select ? selected : undefined}
                tabIndex={select ? 0 : undefined}
                onClick={select ? () => select(lane.id) : undefined}
                onKeyDown={
                  select
                    ? (e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          select(lane.id);
                        }
                      }
                    : undefined
                }
              />
              {laneSelect.correctId === lane.id && laneSelect.result === "bad" && (
                <rect {...r} rx={4} fill="none" stroke={COLORS.ok} strokeWidth={3} strokeDasharray="6 4" pointerEvents="none" />
              )}
            </g>
          );
        })}

      {/* Routes — only after the answer */}
      {routes !== "hidden" &&
        scene.cars.map((car) => {
          if (routeCars && !routeCars.includes(car.id)) return null;
          const route = carRoute(scene, car, waiting[car.id].pos);
          const stroke = routes === "ok" ? COLORS.ok : routes === "alert" ? COLORS.bad : COLORS.ink;
          const faded = routes === "bad" && !car.isPlayer;
          return (
            <path
              key={`route-${car.id}`}
              d={route.path}
              fill="none"
              stroke={stroke}
              strokeWidth={routes === "alert" ? 3 : 2.5}
              strokeDasharray={routes === "alert" ? "6 4" : "6 6"}
              opacity={faded ? 0.5 : 1}
              pointerEvents="none"
            />
          );
        })}

      {/* Signs and lights at the roadside, on the driver's right */}
      {sides.map((side) => {
        const half = roadWidth(roadFor(scene, side)) / 2;
        const light = lightAt(side);
        const base = stopDistance(scene, side);
        return (
          <g key={`side-${side}`}>
            {light && <TrafficLight state={light.state} pos={approachPoint(scene, side, base + 14, half + 14)} />}
            {signsAt(side).map((sign, i) => (
              <Sign key={`${sign.kind}-${i}`} kind={sign.kind} pos={approachPoint(scene, side, base + (light ? 50 : 22) + i * 30, half + 18)} />
            ))}
          </g>
        );
      })}

      {/* Pedestrians on crosswalks, in front of lane 1 */}
      {sides.map((side) => {
        if (!crosswalkAt(side)?.pedestrian) return null;
        const p = approachPoint(scene, side, CROSSWALK_GAP + CROSSWALK_DEPTH / 2, laneOffset(roadFor(scene, side), 1));
        return (
          <g key={`ped-${side}`} transform={`translate(${p.x} ${p.y}) rotate(${angleOf(heading(side)) + 90})`} aria-hidden>
            <ellipse rx={10} ry={6} fill={COLORS.ink} />
            <circle r={4.5} fill={COLORS.white} stroke={COLORS.ink} strokeWidth={1.5} />
          </g>
        );
      })}

      {/* Cars on top */}
      {scene.cars.map((car) => {
        const { Body, ariaKey } = vehicleKind(car.kind);
        return (
          <Body
            key={car.id}
            pos={poses?.[car.id]?.pos ?? waiting[car.id].pos}
            angle={poses?.[car.id]?.angle ?? waiting[car.id].angle}
            label={car.label}
            isPlayer={car.isPlayer}
            tone={alertCars?.includes(car.id) ? "alert" : undefined}
            badge={badges?.[car.id]}
            ariaLabel={t(ariaKey, { label: car.label })}
            onClick={onCarClick ? () => onCarClick(car.id) : undefined}
          />
        );
      })}

      {flash && (
        <motion.rect
          width={SIZE}
          height={SIZE}
          fill={flash === "ok" ? COLORS.ok : COLORS.bad}
          pointerEvents="none"
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.35, 0] }}
          transition={{ duration: 0.7, times: [0, 0.3, 1] }}
        />
      )}
    </svg>
  );
}
