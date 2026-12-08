type Props = {
  /** 0–100. */
  value: number;
  /** ink = done / neutral, warning = current, success / error = readiness colours (home). */
  tone?: "ink" | "warning" | "success" | "error";
  /** md = the home readiness bar (h-2). */
  size?: "sm" | "md";
  /** plain = on a white card; framed = inside a grey box (step outline). */
  track?: "plain" | "framed";
  label?: string;
};

/** Thin 1.5 progress bar from the design. */
const FILL = { ink: "bg-light-on-surface", warning: "bg-warning", success: "bg-success", error: "bg-light-error" } as const;

export default function ProgressBar({ value, tone = "ink", track = "plain", size = "sm", label }: Props) {
  const pct = Math.max(0, Math.min(100, value));
  const trackCls =
    track === "framed"
      ? "bg-light-surface-container-lowest border border-light-outline-variant"
      : "bg-light-surface-container-low";
  return (
    <div
      className={`w-full ${size === "md" ? "h-2" : "h-1.5"} rounded-full overflow-hidden ${trackCls}`}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      aria-label={label}
    >
      <div
        className={`h-full rounded-full ${FILL[tone]}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
