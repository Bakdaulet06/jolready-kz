import { SCENE } from "../palette.ts";
import { VEHICLE_SIZE } from "../geometry.ts";
import VehicleFrame, { type VehicleBodyProps } from "./VehicleFrame.tsx";

const { length: L, width: W } = VEHICLE_SIZE.bus;

/** Bus from the Almaty design: long teal body, dark-teal outline, label (e.g. «BRT») in the middle. */
export default function BusBody(props: VehicleBodyProps) {
  const alert = props.tone === "alert";
  const fill = alert ? SCENE.badFill : props.isPlayer ? SCENE.player : SCENE.bus;
  const stroke = alert ? SCENE.bad : props.isPlayer ? SCENE.playerStroke : SCENE.busStroke;
  return (
    <VehicleFrame {...props} hitRadius={L / 2 + 4} labelSize={10} labelColor={alert ? SCENE.ink : SCENE.busText}>
      <rect x={-W / 2} y={-L / 2} width={W} height={L} rx={4} fill={fill} stroke={stroke} strokeWidth={2} />
      {/* Windscreen across the front, side windows as a light band. */}
      <rect x={-W / 2 + 3} y={-L / 2 + 3} width={W - 6} height={5} rx={1} fill={stroke} opacity={0.5} />
      <rect x={-W / 2 + 3} y={-L / 2 + 12} width={W - 6} height={L - 18} rx={2} fill="none" stroke={stroke} strokeWidth={1} opacity={0.35} />
    </VehicleFrame>
  );
}
