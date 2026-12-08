import { useT } from "../../i18n/useT.ts";
import { fineById } from "../../data/index.ts";
import { formatKzt } from "../../logic/money.ts";

/** "10 МРП · 43 250 ₸" (always computed from MRP_KZT), or the penalty text when the fine isn't money. */
export function useFineText() {
  const { t, pick } = useT();
  return (fineId: string | undefined): string | undefined => {
    const fine = fineById(fineId);
    if (!fine) return undefined;
    if (fine.mrp === undefined) return pick(fine.penalty);
    return t("money.mrpKzt", { n: fine.mrp, kzt: formatKzt(fine.mrp) });
  };
}
