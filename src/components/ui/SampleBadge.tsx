import { useT } from "../../i18n/useT.ts";

/** Marks placeholder content. Only visible in dev builds, so the demo build stays clean. */
export default function SampleBadge({ sample }: { sample?: boolean }) {
  const { t } = useT();
  if (!import.meta.env.DEV || !sample) return null;
  return (
    <span className="ml-1.5 inline-block align-middle px-1 rounded border border-dashed border-light-error font-mono text-label-sm text-light-error">
      {t("common.sample")}
    </span>
  );
}
