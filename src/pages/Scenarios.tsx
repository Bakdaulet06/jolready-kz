import { Link } from "react-router-dom";
import { scenarios, topics } from "../data/index.ts";
import { useT } from "../i18n/useT.ts";
import { useProgress } from "../ProgressContext.ts";
import SampleBadge from "../components/SampleBadge.tsx";
import SceneRenderer from "../components/scene/SceneRenderer.tsx";
import Tag from "../components/ui/Tag.tsx";

export default function Scenarios() {
  const { t, pick } = useT();
  const { attempts } = useProgress();
  const realCount = scenarios.filter((s) => s.real).length;
  const solved = (id: string) => attempts.some((a) => a.itemId === id && a.correct);

  return (
    <section>
      <h1 className="h1">{t("scenarios.title")}</h1>
      <p className="sub mt-1.5">{t("scenarios.sub", { n: scenarios.length, real: realCount })}</p>

      <ul className="mt-6 border-t border-line">
        {scenarios.map((s) => {
          const topic = topics.find((tp) => tp.id === s.topicId);
          const done = solved(s.id);
          return (
            <li key={s.id}>
              <Link
                to={`/scenario/${s.id}`}
                className="grid grid-cols-[72px_1fr_24px] sm:grid-cols-[72px_1fr_150px_110px_24px] gap-[18px] items-center py-3.5 border-b border-line text-[15px] hover:bg-soft"
              >
                <div className="w-[72px] h-[72px] border border-line rounded-[6px] overflow-hidden" aria-hidden>
                  <SceneRenderer scene={s.scene} label="" />
                </div>
                <div>
                  <b>{pick(s.title)}</b>
                  {s.real && <Tag>{t("scenarios.realTag")}</Tag>}
                  <SampleBadge sample={s.sample} />
                  <div className="text-[13px] text-muted mt-[3px]">{s.real ? pick(s.real.place) : pick(topic?.title)}</div>
                  <div className={`sm:hidden text-[13px] mt-[3px] ${done ? "text-ok font-semibold" : "text-muted"}`}>
                    {done ? t("scenarios.done") : t("scenarios.notDone")}
                  </div>
                </div>
                <span className="hidden sm:block text-sm text-muted">{t(`scenarioType.${s.type}`)}</span>
                <span className={`hidden sm:block text-sm ${done ? "text-ok font-semibold" : "text-muted"}`}>
                  {done ? t("scenarios.done") : t("scenarios.notDone")}
                </span>
                <span aria-hidden>→</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
