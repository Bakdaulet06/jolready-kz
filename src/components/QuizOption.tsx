import { useT } from "../i18n/useT.ts";

export type OptionState = "idle" | "right" | "wrong" | "dim";

const LOOK: Record<OptionState, string> = {
  idle: "border-line hover:border-ink",
  right: "border-ok bg-ok-soft",
  wrong: "border-bad bg-bad-soft",
  dim: "border-line text-muted",
};

type Props = {
  letter: string;
  text: string;
  state: OptionState;
  /** Set only on the correct option after answering, or the user's wrong pick. */
  mark?: "yourAnswer" | "correct";
  onPick?: () => void;
};

/** One answer row (design screen 3). Disabled once the question is answered. */
export default function QuizOption({ letter, text, state, mark, onPick }: Props) {
  const { t } = useT();
  return (
    <button
      type="button"
      onClick={onPick}
      disabled={!onPick}
      className={`w-full flex gap-3.5 items-center text-left border rounded-box px-4 py-3.5 text-base mb-2.5 disabled:cursor-default ${LOOK[state]}`}
    >
      <span className="font-bold text-muted w-4 flex-none">{letter}</span>
      <span>{text}</span>
      {mark && (
        <span className={`ml-auto pl-3 font-bold text-sm whitespace-nowrap ${mark === "correct" ? "text-ok" : "text-bad"}`}>
          {mark === "correct" ? t("quiz.correctMark") : t("quiz.yourAnswer")}
        </span>
      )}
    </button>
  );
}
