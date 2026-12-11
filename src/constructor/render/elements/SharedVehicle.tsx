import { useT } from "../../../i18n/useT.ts";
import { vehicleKind } from "../../../components/scene/elements/registry.ts";
import type { Unsupported } from "../../model/scene.ts";
import { CANVAS } from "../palette.ts";
import { SHARED_BODY_SCALE, drivingLength, vehicleAngle, vehiclePosition } from "../geometry.ts";
import type { ElementProps } from "../types.ts";

/**
 * Registry renderer for `bus` and `scooter`: the same body as in lessons and the Almaty section
 * (components/scene/elements), scaled to constructor size. Selection / highlight frames match CarBody.
 */
export function SharedVehicleElement({ p, g, pose, selected, highlighted, badge, onSelect }: ElementProps<Unsupported>) {
  const { t } = useT();
  const { Body, width } = vehicleKind(p.kind);
  const pos = pose?.pos ?? vehiclePosition(g, p);
  const angle = pose?.angle ?? vehicleAngle(p);
  const L = drivingLength(p);
  const W = width * SHARED_BODY_SCALE;
  return (
    <g>
      {(selected || highlighted) && (
        <g transform={`translate(${pos.x} ${pos.y}) rotate(${angle})`} pointerEvents="none">
          <rect
            x={-W / 2 - 7}
            y={-L / 2 - 7}
            width={W + 14}
            height={L + 14}
            rx={9}
            fill={highlighted ? CANVAS.accentSoft : "none"}
            fillOpacity={0.6}
            stroke={CANVAS.accent}
            strokeWidth={selected ? 3 : 2}
            strokeDasharray={selected ? undefined : "5 4"}
          />
        </g>
      )}
      <Body
        pos={pos}
        angle={angle}
        label={p.label}
        isPlayer={p.kind === "scooter" && p.isMe}
        badge={badge}
        scale={SHARED_BODY_SCALE}
        ariaLabel={t(`builder.canvas.${p.kind}`, { label: p.label })}
        onClick={onSelect}
      />
    </g>
  );
}
