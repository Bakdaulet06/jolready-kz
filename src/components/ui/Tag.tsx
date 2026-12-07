import type { ReactNode } from "react";

/** Small outlined tag, e.g. "Алматы" next to real scenarios. */
export default function Tag({ children }: { children: ReactNode }) {
  return (
    <span className="ml-2 inline-block border border-ink rounded-tag px-1.5 text-[11px] font-bold leading-[18px] align-middle whitespace-nowrap">
      {children}
    </span>
  );
}
