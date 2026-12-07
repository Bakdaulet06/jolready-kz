import { useT } from "../i18n/useT.ts";

/** Marks placeholder content. Only visible in dev builds, so the demo build stays clean. */
export default function SampleBadge({ sample }: { sample?: boolean }) {
  const { t } = useT();
  if (!import.meta.env.DEV || !sample) return null;
  return (
    <span className="ml-2 inline-block rounded border border-dashed border-bad px-1.5 text-[10px] font-bold tracking-wider text-bad align-middle">
      {t("common.sample")}
    </span>
  );
}
