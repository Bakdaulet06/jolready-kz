import { useT } from "../i18n/useT.ts";

// Stub — readiness, topic bars, Review next and Reset progress come on Day 3.
export default function Dashboard() {
  const { t } = useT();
  return (
    <section>
      <h1 className="text-2xl font-bold mb-2">{t("dashboard.title")}</h1>
      <p className="opacity-60">{t("common.comingSoon")}</p>
    </section>
  );
}
