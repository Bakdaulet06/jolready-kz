import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { refPath } from "../../logic/reference.ts";

/** Small mono chip that opens another reference card ("Знак 2.4", "п. 13.9 ПДД РК"). Plain text if the id has no screen. */
export default function RefLinkChip({ id, children }: { id: string; children: ReactNode }) {
  const cls = "px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-low font-mono text-label-sm text-light-on-surface";
  const path = refPath(id);
  if (!path) return <span className={cls}>{children}</span>;
  return (
    <Link to={path} className={`${cls} hover:bg-light-surface-container transition-colors duration-state-change`}>
      {children}
    </Link>
  );
}
