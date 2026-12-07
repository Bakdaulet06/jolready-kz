import ProgressBar, { type BarTone } from "./ui/ProgressBar.tsx";

type Props = { name: string; score: number; tone: BarTone };

/** One "По темам" row: name, %, thin bar. The % turns red only when the topic is weak. */
export default function TopicBar({ name, score, tone }: Props) {
  return (
    <div className="grid grid-cols-[1fr_40px] gap-x-2.5 gap-y-1 items-center text-sm mt-3">
      <span>{name}</span>
      <span className={`num text-right ${tone === "bad" ? "text-bad" : ""}`}>{score}%</span>
      <ProgressBar value={score} tone={tone} label={name} className="col-span-2" />
    </div>
  );
}
