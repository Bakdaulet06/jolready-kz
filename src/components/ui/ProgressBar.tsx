export type BarTone = "ink" | "ok" | "bad";

const FILL: Record<BarTone, string> = { ink: "bg-ink", ok: "bg-ok", bad: "bg-bad" };

type Props = {
  value: number; // 0–100
  tone?: BarTone;
  height?: 4 | 6;
  label?: string;
  className?: string;
};

export default function ProgressBar({ value, tone = "ink", height = 4, label, className = "" }: Props) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      aria-label={label}
      className={`bg-line rounded-[2px] overflow-hidden ${height === 6 ? "h-1.5" : "h-1"} ${className}`}
    >
      <div className={`h-full ${FILL[tone]}`} style={{ width: `${pct}%` }} />
    </div>
  );
}
