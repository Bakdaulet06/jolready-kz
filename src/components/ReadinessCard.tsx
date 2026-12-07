import { useT } from "../i18n/useT.ts";
import { READY_THRESHOLD } from "../logic/readiness.ts";
import Box from "./ui/Box.tsx";
import ProgressBar from "./ui/ProgressBar.tsx";

/** Overall readiness: big number, bar, and how much is needed. */
export default function ReadinessCard({ value }: { value: number }) {
  const { t } = useT();
  return (
    <Box>
      <p className="label">{t("readiness.title")}</p>
      <p className="num text-[56px] font-bold tracking-[-2px] leading-none mt-2.5">{value}%</p>
      <ProgressBar value={value} height={6} label={t("readiness.title")} className="mt-3.5" />
      <p className="sub text-[13px] mt-2.5">{t("readiness.hint", { n: READY_THRESHOLD })}</p>
    </Box>
  );
}
