import { useT } from "../../../i18n/useT.ts";
import type { ConstructorScene, Unsupported } from "../../model/scene.ts";
import { MESSAGES } from "../../solver/citations.ts";
import type { EditorAction } from "../editorState.ts";
import { DeleteButton } from "../fields.tsx";

/** Bus / scooter (only arrive from lesson scenes): no properties yet, just the calm note and delete. */
export default function UnsupportedPanel({ p, dispatch }: { scene: ConstructorScene; p: Unsupported; dispatch: (a: EditorAction) => void }) {
  const { t, pick } = useT();
  return (
    <div className="flex flex-col gap-4">
      <p className="font-body text-body-md text-light-on-surface-variant">{pick(MESSAGES.busOrScooter.message)}</p>
      <DeleteButton label={t("builder.props.delete")} onClick={() => dispatch({ type: "remove", id: p.id })} />
    </div>
  );
}
