type Props = {
  items: { id: string; label: string }[];
  active: string;
  onSelect: (id: string) => void;
  label: string;
  /** sm = the rules / fines header pills (px-3 py-1.5); md = sign groups and signal pills (px-3.5 py-2). */
  size?: "sm" | "md";
};

const ON = "border-warning bg-warning-container text-on-warning-container";
const OFF = "border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:bg-light-surface-container-low";

/** Row of filter buttons; the active one in the accent colour (sign groups, rule topics, fine topics). */
export default function FilterPills({ items, active, onSelect, label, size = "md" }: Props) {
  const pad = size === "sm" ? "px-3 py-1.5" : "px-3.5 py-2";
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label={label}>
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          aria-pressed={item.id === active}
          onClick={() => onSelect(item.id)}
          className={`${pad} rounded border font-label text-label-sm transition-colors duration-state-change ${item.id === active ? ON : OFF}`}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
