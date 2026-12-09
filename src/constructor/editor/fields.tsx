// Standard property fields of the builder design (segmented buttons, toggle row). Panels are built only from these.
import Icon from "../../components/ui/Icon.tsx";

const ON = "border-warning bg-warning-container text-on-warning-container";
const OFF = "border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low";

export type Option<V extends string | number> = { value: V; label: string; icon?: string; disabled?: boolean; mono?: boolean };

const COLS: Record<number, string> = { 2: "grid-cols-2", 3: "grid-cols-3", 4: "grid-cols-4", 5: "grid-cols-5", 6: "grid-cols-6" };

export function Segmented<V extends string | number>({
  label,
  options,
  value,
  onChange,
  cols = options.length,
}: {
  label: string;
  options: Option<V>[];
  value: V | undefined;
  onChange: (v: V) => void;
  cols?: number;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="font-label text-label-sm text-light-on-surface-variant">{label}</span>
      <div className={`grid ${COLS[cols] ?? "grid-cols-4"} gap-1`} role="group" aria-label={label}>
        {options.map((o) => {
          const active = o.value === value;
          return (
            <button
              key={String(o.value)}
              type="button"
              aria-pressed={active}
              disabled={o.disabled}
              onClick={() => onChange(o.value)}
              className={`min-w-0 rounded border ${o.icon ? "py-2 px-2.5 flex items-center gap-1.5" : "py-1.5"} ${o.mono ? "font-mono" : "font-label"} text-label-sm transition-colors duration-state-change disabled:opacity-40 disabled:cursor-not-allowed ${active ? ON : OFF}`}
            >
              {o.icon && <Icon name={o.icon} size={16} />}
              <span className="truncate">{o.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center justify-between gap-2 p-2.5 rounded border border-light-outline-variant bg-light-surface-container-low cursor-pointer">
      <span className="font-label text-label-md text-light-on-surface">{label}</span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="rounded border-light-outline accent-warning" />
    </label>
  );
}

export function DeleteButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full py-2 px-3 rounded border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-error-container hover:text-light-on-error-container font-label text-label-sm text-light-on-surface-variant flex items-center justify-center gap-1.5 transition-colors duration-state-change"
    >
      <Icon name="delete" size={16} />
      <span>{label}</span>
    </button>
  );
}
