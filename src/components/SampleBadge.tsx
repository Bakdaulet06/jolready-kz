import { useT } from "../i18n/useT.ts";

/** Marks placeholder content. Only visible in dev builds, so the demo build stays clean. */
export default function SampleBadge({ sample }: { sample?: boolean }) {
  const { t } = useT();
  if (!import.meta.env.DEV || !sample) return null;
  return (
    <span className="ml-1.5 inline-block border border-dashed border-bad rounded-tag px-1 text-[10px] font-bold leading-4 text-bad align-middle">
      {t("common.sample")}
    </span>
  );
}
