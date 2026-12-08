type Props = {
  /** 0–100. */
  value: number;
  /** ink = done / neutral, warning = current. */
  tone?: "ink" | "warning";
  /** plain = on a white card; framed = inside a grey box (step outline). */
  track?: "plain" | "framed";
  label?: string;
};

/** Thin 1.5 progress bar from the design. */
export default function ProgressBar({ value, tone = "ink", track = "plain", label }: Props) {
  const pct = Math.max(0, Math.min(100, value));
  const trackCls =
    track === "framed"
      ? "bg-light-surface-container-lowest border border-light-outline-variant"
      : "bg-light-surface-container-low";
  return (
    <div
      className={`w-full h-1.5 rounded-full overflow-hidden ${trackCls}`}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      aria-label={label}
    >
      <div
        className={`h-full rounded-full ${tone === "warning" ? "bg-warning" : "bg-light-on-surface"}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
