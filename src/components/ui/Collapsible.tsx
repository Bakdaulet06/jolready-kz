import { useId, useState, type ReactNode } from "react";
import Icon from "./Icon.tsx";

/** Box with a header button that shows / hides its body; closed by default ("Официальный текст"). */
export default function Collapsible({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const bodyId = useId();
  return (
    <div className="rounded border border-light-outline-variant bg-light-surface-container-lowest">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={bodyId}
        className="w-full p-3.5 flex items-center justify-between text-left hover:bg-light-surface-container-low transition-colors duration-state-change"
      >
        <span className="font-label text-label-md text-light-on-surface">{title}</span>
        <Icon name={open ? "expand_less" : "expand_more"} className="text-light-on-surface-variant" />
      </button>
      {open && (
        <div id={bodyId} className="px-4 pb-4 pt-3 border-t border-light-outline-variant font-body text-body-sm text-light-on-surface-variant">
          {children}
        </div>
      )}
    </div>
  );
}
