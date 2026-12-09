import { useT } from "../../../i18n/useT.ts";
import { APPROACHES, isVehicle, lanesAt, presentApproaches, type ConstructorScene, type Maneuver, type Vehicle } from "../../model/scene.ts";
import type { EditorAction } from "../editorState.ts";
import type { VehiclePatch } from "../operations.ts";
import { DeleteButton, Segmented, Toggle } from "../fields.tsx";

const LETTERS = ["A", "B", "C", "D", "E", "F"];
const MANEUVERS: { value: Maneuver; icon: string }[] = [
  { value: "straight", icon: "arrow_upward" },
  { value: "left", icon: "turn_left" },
  { value: "right", icon: "turn_right" },
  { value: "uturn", icon: "u_turn_left" },
];

/** Properties of a car or an emergency vehicle (design: «Свойства: Машина A»). */
export default function VehiclePanel({ scene, p, dispatch }: { scene: ConstructorScene; p: Vehicle; dispatch: (a: EditorAction) => void }) {
  const { t } = useT();
  const update = (patch: VehiclePatch) => dispatch({ type: "updateVehicle", id: p.id, patch });
  const taken = new Set(scene.participants.filter((o): o is Vehicle => o.id !== p.id && isVehicle(o)).map((o) => o.label));
  const present = presentApproaches(scene.layout);
  const lanes = lanesAt(scene.layout, p.from);
  const letters = LETTERS.includes(p.label) ? LETTERS : [...LETTERS.slice(0, 5), p.label];

  return (
    <div className="flex flex-col gap-4">
      <Segmented
        label={t("builder.props.letter")}
        cols={6}
        value={p.label}
        onChange={(label) => update({ label })}
        options={letters.map((l) => ({ value: l, label: l, mono: true, disabled: taken.has(l) }))}
      />
      <Segmented
        label={t("builder.props.from")}
        value={p.from}
        onChange={(from) => update({ from })}
        options={APPROACHES.map((a) => ({ value: a, label: t(`builder.sideShort.${a}`), disabled: !present.includes(a) }))}
      />
      {lanes > 1 && (
        <Segmented
          label={t("builder.props.lane")}
          value={p.lane}
          onChange={(lane) => update({ lane })}
          options={Array.from({ length: lanes }, (_, i) => ({ value: i + 1, label: String(i + 1), mono: true }))}
        />
      )}
      <Segmented
        label={t("builder.props.maneuver")}
        cols={2}
        value={p.maneuver}
        onChange={(maneuver) => update({ maneuver })}
        options={MANEUVERS.map((m) => ({ value: m.value, label: t(`builder.props.${m.value}`), icon: m.icon }))}
      />
      {p.kind === "car" && <Toggle label={t("builder.props.isMe")} checked={!!p.isMe} onChange={(isMe) => update({ isMe })} />}
      {p.kind === "emergency" && <Toggle label={t("builder.props.siren")} checked={p.siren} onChange={(siren) => update({ siren })} />}
      <DeleteButton label={t("builder.props.delete")} onClick={() => dispatch({ type: "remove", id: p.id })} />
    </div>
  );
}
