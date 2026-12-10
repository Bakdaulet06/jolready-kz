import { SCENE } from "../palette.ts";
import { VEHICLE_SIZE } from "../geometry.ts";
import VehicleFrame, { type VehicleBodyProps } from "./VehicleFrame.tsx";

const { length: L, width: W } = VEHICLE_SIZE.scooter;

/** Electric scooter seen from above: narrow deck, handlebar at the front. White / ink like cars; yellow for the player. */
export default function ScooterBody(props: VehicleBodyProps) {
  const alert = props.tone === "alert";
  const fill = alert ? SCENE.badFill : props.isPlayer ? SCENE.player : SCENE.car;
  const stroke = alert ? SCENE.bad : props.isPlayer ? SCENE.playerStroke : SCENE.ink;
  return (
    <VehicleFrame {...props} hitRadius={20} labelSize={9} labelColor={props.isPlayer && !alert ? SCENE.playerText : SCENE.ink}>
      {props.isPlayer && (
        <rect x={-W / 2 - 4} y={-L / 2 - 6} width={W + 8} height={L + 10} rx={5} fill="none" stroke={SCENE.ink} strokeWidth={1.2} strokeDasharray="3 3" />
      )}
      <line x1={-W / 2 - 3} y1={-L / 2 + 1} x2={W / 2 + 3} y2={-L / 2 + 1} stroke={stroke} strokeWidth={2.5} strokeLinecap="round" />
      <rect x={-W / 2} y={-L / 2 + 3} width={W} height={L - 3} rx={W / 2} fill={fill} stroke={stroke} strokeWidth={1.8} />
    </VehicleFrame>
  );
}
