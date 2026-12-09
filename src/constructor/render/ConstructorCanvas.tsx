// Layer 3 — the constructor canvas (design tpl-builder*). Draws a ConstructorScene as SVG layers:
// ground → roads → markings (centre lines, stop lines, crosswalks, main-road line) → signs → lights → paths
// → participants → UI (entry zones, «+» buttons, empty hint).
// Pure view: selection, highlights, badges and animation poses all come in as props; clicks go out as callbacks.
import type { ReactNode } from "react";
import { useT } from "../../i18n/useT.ts";
import { controlAt, signClasses, hasLights, type Approach, type ConstructorScene, type Participant } from "../model/scene.ts";
import {
  CX,
  CY,
  H,
  W,
  armLength,
  geometryOf,
  inLaneOffset,
  laneWidth,
  sidePoint,
  stopLine,
  toPathD,
  type CanvasGeometry,
  type Vec,
} from "./geometry.ts";
import { CANVAS, HEADLINE } from "./palette.ts";
import { elementFor, pathOf } from "./registry.ts";
import Crosswalk from "./elements/Crosswalk.tsx";
import Sign from "./elements/Sign.tsx";
import TrafficLight from "./elements/TrafficLight.tsx";
import type { ElementProps, Pose } from "./types.ts";

export type CanvasSelection = { kind: "participant"; id: string } | { kind: "approach"; side: Approach } | null;

type Props = {
  scene: ConstructorScene;
  /** Accessible name of the picture. */
  label: string;
  selection?: CanvasSelection;
  /** Calm highlights: participant ids and/or "approach:X" (validation problems, changed rows…). */
  highlight?: string[];
  /** Order number per participant id. */
  badges?: Record<string, number>;
  /** Result view: the participants of the active step — drawn like selected, with strong paths; the other paths fade. */
  focus?: string[];
  /** Animation frame per participant id. */
  poses?: Record<string, Pose>;
  /** Manoeuvre arrows: "all" = faint for everyone, strong for the selected one; "selected" = only the selected one. */
  paths?: "all" | "selected" | "none";
  onSelectParticipant?: (id: string) => void;
  onSelectApproach?: (side: Approach) => void;
  /** When set, a «+» is drawn at the end of every approach. */
  onAdd?: (side: Approach) => void;
  /** Drag & drop from the palette: while `dropActive`, every approach is a highlighted drop zone. */
  dropActive?: boolean;
  onDropData?: (side: Approach, data: DataTransfer) => void;
};

const line = (a: Vec, b: Vec) => ({ x1: a.x, y1: a.y, x2: b.x, y2: b.y });

function Activatable({ onActivate, label, children }: { onActivate?: () => void; label: string; children: ReactNode }) {
  if (!onActivate) return <>{children}</>;
  return (
    <g
      role="button"
      aria-label={label}
      tabIndex={0}
      className="cursor-pointer outline-none [&:focus-visible>*]:stroke-[#B45309]"
      onClick={onActivate}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onActivate();
        }
      }}
    >
      {children}
    </g>
  );
}

/** Rectangle covering the arm on `side` from the junction edge to the picture edge. */
function armRect(g: CanvasGeometry, side: Approach, from = 0) {
  const a = sidePoint(g, side, from, -g.outHalf[side]);
  const b = sidePoint(g, side, armLength(g, side), g.inHalf[side]);
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: Math.abs(a.x - b.x), height: Math.abs(a.y - b.y) };
}

export default function ConstructorCanvas({
  scene,
  label,
  selection = null,
  highlight = [],
  badges,
  focus,
  poses,
  paths = "all",
  onSelectParticipant,
  onSelectApproach,
  onAdd,
  dropActive = false,
  onDropData,
}: Props) {
  const { t } = useT();
  const g = geometryOf(scene);
  const { box } = g;
  const isSelected = (p: Participant) => (selection?.kind === "participant" && selection.id === p.id) || !!focus?.includes(p.id);
  const sideName = (side: Approach) => t(`builder.side.${side}`);

  // Main road line (no lights, signs define a main road).
  const classes = hasLights(scene) ? null : signClasses(scene);
  const mainRoad = classes?.kind === "ok" ? classes.main : [];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={label} className="block w-full h-auto select-none">
      {/* Ground with the four sidewalk blocks */}
      <rect width={W} height={H} fill={CANVAS.ground} />
      <rect x={0} y={0} width={box.x0 - 4} height={box.y0 - 4} rx={8} fill={CANVAS.block} />
      <rect x={box.x1 + 4} y={0} width={W - box.x1 - 4} height={box.y0 - 4} rx={8} fill={CANVAS.block} />
      <rect x={0} y={box.y1 + 4} width={box.x0 - 4} height={H - box.y1 - 4} rx={8} fill={CANVAS.block} />
      <rect x={box.x1 + 4} y={box.y1 + 4} width={W - box.x1 - 4} height={H - box.y1 - 4} rx={8} fill={CANVAS.block} />
      {g.closed && <ClosedSideBlock g={g} />}

      {/* Roads */}
      <rect x={box.x0} y={box.y0} width={box.x1 - box.x0} height={box.y1 - box.y0} fill={CANVAS.road} />
      {g.present.map((side) => (
        // Overlap the junction box by 2 px so no anti-aliasing seam shows between them.
        <rect key={`road-${side}`} {...armRect(g, side, -2)} fill={CANVAS.road} />
      ))}

      {/* Markings: centre line, lane lines, stop lines, crosswalks */}
      {g.present.map((side) => {
        const far = armLength(g, side);
        const stop = stopLine(g, side);
        const lanes: number[] = [];
        for (let k = 1; k < g.inLanes[side]; k++) lanes.push(k * laneWidth(g.inLanes[side]));
        for (let k = 1; k < g.outLanes[side]; k++) lanes.push(-k * laneWidth(g.outLanes[side]));
        return (
          <g key={`mark-${side}`}>
            <line {...line(sidePoint(g, side, 16, 0), sidePoint(g, side, far, 0))} stroke={CANVAS.marking} strokeWidth={2} strokeDasharray="10 8" />
            {lanes.map((o) => (
              <line key={o} {...line(sidePoint(g, side, stop + 4, o), sidePoint(g, side, far, o))} stroke={CANVAS.marking} strokeWidth={1.5} strokeDasharray="6 10" opacity={0.7} />
            ))}
            <line {...line(sidePoint(g, side, stop, 4), sidePoint(g, side, stop, g.inHalf[side] - 4))} stroke={CANVAS.stopLine} strokeWidth={3} />
            {scene.approaches[side]?.crosswalk && <Crosswalk g={g} side={side} />}
          </g>
        );
      })}
      {mainRoad.length === 2 && (
        <path
          d={toPathD([sidePoint(g, mainRoad[0], armLength(g, mainRoad[0]), 0), { x: CX, y: CY }, sidePoint(g, mainRoad[1], armLength(g, mainRoad[1]), 0)])}
          fill="none"
          stroke={CANVAS.accentSoft}
          strokeWidth={4}
          strokeDasharray="6 4"
          opacity={0.7}
          pointerEvents="none"
        />
      )}

      {/* Selected approach (regulation panel open) */}
      {selection?.kind === "approach" && g.present.includes(selection.side) && (
        <rect {...armRect(g, selection.side)} fill={CANVAS.accentSoft} fillOpacity={0.24} stroke={CANVAS.accent} strokeWidth={2.5} strokeDasharray="6 4" pointerEvents="none" />
      )}

      {/* Signs */}
      {g.present.map((side) => {
        const c = controlAt(scene, side);
        if (c.kind !== "sign") return null;
        const pos = sidePoint(g, side, stopLine(g, side) + 18, g.inHalf[side] + 22);
        // Plate 7.13 hangs next to the sign, further out along the roadside (never over the road).
        const platePos = sidePoint(g, side, stopLine(g, side) + 48, g.inHalf[side] + 22);
        const plate = c.sign === "main" && c.mainDirection ? { roads: g.present, main: c.mainDirection, offset: { x: platePos.x - pos.x, y: platePos.y - pos.y } } : undefined;
        return (
          <Sign
            key={`sign-${side}`}
            kind={c.sign}
            plate={plate}
            pos={pos}
            highlighted={highlight.includes(`approach:${side}`)}
          />
        );
      })}

      {/* Lights */}
      {g.present.map((side) => {
        const c = controlAt(scene, side);
        if (c.kind !== "light") return null;
        return (
          <TrafficLight
            key={`light-${side}`}
            state={c.state}
            arrow={c.arrow}
            pos={sidePoint(g, side, stopLine(g, side) + 30, g.inHalf[side] + 22)}
            highlighted={highlight.includes(`approach:${side}`)}
          />
        );
      })}
      {/* Approaches without a sign or light but flagged by validation (e.g. lights missing there) */}
      {g.present.map((side) => {
        if (controlAt(scene, side).kind !== "none" || !highlight.includes(`approach:${side}`)) return null;
        const c = sidePoint(g, side, stopLine(g, side) + 18, g.inHalf[side] + 22);
        return <circle key={`hl-${side}`} cx={c.x} cy={c.y} r={14} fill={CANVAS.accentSoft} stroke={CANVAS.accent} strokeWidth={2} strokeDasharray="4 3" />;
      })}

      {/* Manoeuvre paths */}
      {paths !== "none" &&
        !poses &&
        scene.participants.map((p) => {
          if (p.kind === "pedestrian") return null;
          const sel = isSelected(p);
          if (paths === "selected" && !sel) return null;
          return (
            <path
              key={`path-${p.id}`}
              d={toPathD(pathOf(g, p).slice(1))}
              fill="none"
              stroke={sel ? CANVAS.pathSelected : CANVAS.path}
              strokeWidth={sel ? 3 : 2}
              strokeDasharray={sel ? "6 4" : "5 4"}
              opacity={sel ? 0.95 : focus ? 0.3 : 0.55}
              pointerEvents="none"
            />
          );
        })}

      {/* Entry zones (tap an approach to set its regulation) */}
      {onSelectApproach &&
        g.present.map((side) => (
          <Activatable key={`zone-${side}`} label={t("builder.canvas.approach", { side: sideName(side) })} onActivate={() => onSelectApproach(side)}>
            <rect {...armRect(g, side)} fill="transparent" stroke="transparent" strokeWidth={2} />
          </Activatable>
        ))}

      {/* Participants */}
      {scene.participants.map((p) => {
        const Render = elementFor(p).Render as (props: ElementProps) => ReactNode;
        return (
          <Render
            key={p.id}
            p={p}
            g={g}
            pose={poses?.[p.id]}
            selected={isSelected(p)}
            highlighted={highlight.includes(p.id)}
            badge={badges?.[p.id]}
            onSelect={onSelectParticipant ? () => onSelectParticipant(p.id) : undefined}
          />
        );
      })}

      {/* UI: «+» buttons, empty hint */}
      {onAdd &&
        g.present.map((side) => {
          const p = sidePoint(g, side, armLength(g, side) - 36, inLaneOffset(g, side, 1));
          return (
            <Activatable key={`plus-${side}`} label={t("builder.canvas.add", { side: sideName(side) })} onActivate={() => onAdd(side)}>
              <circle cx={p.x} cy={p.y} r={13} fill={CANVAS.white} stroke={CANVAS.plusStroke} strokeWidth={1.5} />
              <path d={`M${p.x - 5} ${p.y} H${p.x + 5} M${p.x} ${p.y - 5} V${p.y + 5}`} stroke={CANVAS.ink} strokeWidth={2} strokeLinecap="round" />
            </Activatable>
          );
        })}
      {/* Drop zones on top of everything while dragging from the palette */}
      {dropActive &&
        onDropData &&
        g.present.map((side) => (
          <rect
            key={`drop-${side}`}
            {...armRect(g, side)}
            fill={CANVAS.accentSoft}
            fillOpacity={0.25}
            stroke={CANVAS.accent}
            strokeWidth={2}
            strokeDasharray="6 4"
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = "copy";
            }}
            onDrop={(e) => {
              e.preventDefault();
              onDropData(side, e.dataTransfer);
            }}
          />
        ))}
      {scene.participants.length === 0 && !dropActive && (
        <g pointerEvents="none">
          <rect x={CX - 170} y={CY - 24} width={340} height={48} rx={8} fill={CANVAS.white} stroke={CANVAS.hintStroke} strokeWidth={1.5} />
          <text x={CX} y={CY + 5} textAnchor="middle" fontFamily={HEADLINE} fontWeight={600} fontSize={14} fill={CANVAS.ink}>
            {t("builder.canvas.empty")}
          </text>
        </g>
      )}
    </svg>
  );
}

/** T junction: the closed side is ground, with a sidewalk block along the through road. */
function ClosedSideBlock({ g }: { g: CanvasGeometry }) {
  const { box } = g;
  const r = { N: { x: 0, y: 0, width: W, height: box.y0 - 4 }, S: { x: 0, y: box.y1 + 4, width: W, height: H - box.y1 - 4 }, W: { x: 0, y: 0, width: box.x0 - 4, height: H }, E: { x: box.x1 + 4, y: 0, width: W - box.x1 - 4, height: H } }[g.closed!];
  return <rect {...r} rx={8} fill={CANVAS.block} />;
}
