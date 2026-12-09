import { useT } from "../../../i18n/useT.ts";
import { controlAt, hasCrosswalk, lanesAt, presentApproaches, type Approach, type ConstructorScene, type Control, type LightState, type SignKind } from "../../model/scene.ts";
import type { EditorAction } from "../editorState.ts";
import { MAX_LANES } from "../operations.ts";
import { Segmented, Toggle } from "../fields.tsx";

/** Regulation of one approach (design builder-states, state 4): none / sign / light, its details, lanes, crosswalk. */
export default function RegulationPanel({ scene, side, dispatch }: { scene: ConstructorScene; side: Approach; dispatch: (a: EditorAction) => void }) {
  const { t } = useT();
  const c = controlAt(scene, side);
  const set = (control: Control) => dispatch({ type: "setControl", side, control });
  const others = presentApproaches(scene.layout).filter((a) => a !== side);

  return (
    <div className="flex flex-col gap-4">
      <Segmented
        label={t("builder.props.control")}
        value={c.kind}
        onChange={(kind) => set(kind === "none" ? { kind } : kind === "sign" ? { kind, sign: "main" } : { kind, state: "green" })}
        options={(["none", "sign", "light"] as const).map((k) => ({ value: k, label: t(`builder.props.${k}`) }))}
      />

      {c.kind === "sign" && (
        <>
          <Segmented<SignKind>
            label={t("builder.props.signKind")}
            value={c.sign}
            onChange={(sign) => set({ kind: "sign", sign })}
            options={[
              { value: "main", label: t("builder.props.signMain") },
              { value: "yield", label: t("builder.props.signYield") },
              { value: "stop", label: t("builder.props.signStop") },
            ]}
          />
          {c.sign === "main" && (
            <Segmented<Approach | "none">
              label={t("builder.props.plate")}
              cols={others.length + 1}
              value={c.mainDirection?.find((a) => a !== side) ?? "none"}
              onChange={(to) => set(to === "none" ? { kind: "sign", sign: "main" } : { kind: "sign", sign: "main", mainDirection: [side, to] })}
              options={[{ value: "none", label: t("builder.props.none") }, ...others.map((a) => ({ value: a, label: t(`builder.sideShort.${a}`) }))]}
            />
          )}
        </>
      )}

      {c.kind === "light" && (
        <>
          <Segmented<LightState>
            label={t("builder.props.lightState")}
            value={c.state}
            onChange={(state) => set(c.arrow ? { kind: "light", state, arrow: c.arrow } : { kind: "light", state })}
            options={(["red", "yellow", "green"] as const).map((s) => ({ value: s, label: t(`builder.props.${s}`) }))}
          />
          <Segmented<"none" | "left" | "right">
            label={t("builder.props.arrow")}
            value={c.arrow ?? "none"}
            onChange={(arrow) => set(arrow === "none" ? { kind: "light", state: c.state } : { kind: "light", state: c.state, arrow })}
            options={(["none", "left", "right"] as const).map((a) => ({ value: a, label: t(`builder.props.${a}`) }))}
          />
        </>
      )}

      <Segmented
        label={t("builder.props.lanes")}
        value={lanesAt(scene.layout, side)}
        onChange={(lanes) => dispatch({ type: "setLanes", side, lanes })}
        options={Array.from({ length: MAX_LANES }, (_, i) => ({ value: i + 1, label: String(i + 1), mono: true }))}
      />
      <Toggle label={t("builder.props.crosswalkToggle")} checked={hasCrosswalk(scene, side)} onChange={(on) => dispatch({ type: "setCrosswalk", side, on })} />
    </div>
  );
}
