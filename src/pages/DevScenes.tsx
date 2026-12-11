// DEV ONLY (route /dev/scenes, not in production builds). Draws every Almaty sample scene so the data and
// the new elements (bus, scooter, strips, courtyards) can be checked by eye. Remove once the Almaty screens exist.
import { useState } from "react";
import SceneRenderer, { type RouteMode } from "../components/scene/SceneRenderer.tsx";
import { almaty } from "../data/index.ts";
import { useT } from "../i18n/useT.ts";

export default function DevScenes() {
  const { t, pick } = useT();
  const [routes, setRoutes] = useState<RouteMode>("hidden");
  return (
    <main className="flex-1 min-w-0 px-6 py-6 flex flex-col gap-4">
      <header className="flex items-center justify-between gap-3 pb-3 border-b border-light-outline-variant">
        <h1 className="font-headline text-headline-md text-light-on-surface">DEV · Almaty scenes ({almaty.scenarios.length})</h1>
        <button
          type="button"
          onClick={() => setRoutes(routes === "hidden" ? "ok" : "hidden")}
          className="px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-sm text-light-on-surface"
        >
          {routes === "hidden" ? "Show routes" : "Hide routes"}
        </button>
      </header>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {almaty.scenarios.map((s) => (
          <section key={s.id} className="rounded border border-light-outline-variant bg-light-surface-container-lowest p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2 font-mono text-label-sm text-light-on-surface-variant">
              <span>{s.id}</span>
              <span>
                {s.set ?? "—"} · {t(`almaty.category.${s.category}`)}
              </span>
            </div>
            <div className="rounded border border-light-outline-variant overflow-hidden">
              <SceneRenderer scene={s.scene} label={pick(s.prompt)} routes={routes} />
            </div>
            <p className="font-body text-body-sm text-light-on-surface">{pick(s.prompt)}</p>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              {s.actions.map((a) => (a === s.correct ? `[${t(`almaty.action.${a}`)}]` : t(`almaty.action.${a}`))).join(" · ")}
            </p>
          </section>
        ))}
      </div>
    </main>
  );
}
