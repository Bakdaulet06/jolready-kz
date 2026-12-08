import type { ReactNode } from "react";

/** Small outlined label ("Теория", "Сложно"). */
export default function Tag({ children }: { children: ReactNode }) {
  return (
    <span className="px-2.5 py-1 rounded border border-light-outline-variant bg-light-surface-container-low font-label text-label-sm text-light-on-surface shrink-0">
      {children}
    </span>
  );
}
