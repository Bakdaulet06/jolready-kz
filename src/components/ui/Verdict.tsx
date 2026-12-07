import type { ReactNode } from "react";

/** Big coloured result word: "Верно" / "Неверно" / "Столкновение". */
export default function Verdict({ ok, children }: { ok: boolean; children: ReactNode }) {
  return <p className={`text-[20px] font-bold ${ok ? "text-ok" : "text-bad"}`}>{children}</p>;
}
