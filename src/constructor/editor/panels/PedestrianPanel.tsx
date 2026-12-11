import { useT } from "../../../i18n/useT.ts";
import { APPROACHES, presentApproaches, type ConstructorScene, type Pedestrian } from "../../model/scene.ts";
import type { EditorAction } from "../editorState.ts";
import { DeleteButton, Segmented } from "../fields.tsx";

/** Properties of a pedestrian: which crosswalk they are on. */
export default function PedestrianPanel({ scene, p, dispatch }: { scene: ConstructorScene; p: Pedestrian; dispatch: (a: EditorAction) => void }) {
  const { t } = useT();
  const present = presentApproaches(scene.layout);
  return (
    <div className="flex flex-col gap-4">
      <Segmented
        label={t("builder.props.crosswalk")}
        value={p.crosswalk}
        onChange={(crosswalk) => dispatch({ type: "updatePedestrian", id: p.id, patch: { crosswalk } })}
        options={APPROACHES.map((a) => ({ value: a, label: t(`builder.sideShort.${a}`), disabled: !present.includes(a) }))}
      />
      <DeleteButton label={t("builder.props.delete")} onClick={() => dispatch({ type: "remove", id: p.id })} />
    </div>
  );
}
