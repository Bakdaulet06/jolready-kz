import { useProgress } from "../ProgressContext.ts";
import { useT } from "../i18n/useT.ts";
import type { Lang } from "../types.ts";

const LANGS: Lang[] = ["ru", "kz"];

export default function LanguageSwitch() {
  const { setLang } = useProgress();
  const { t, lang } = useT();

  return (
    <div role="group" aria-label={t("lang.label")} className="flex rounded-lg bg-white/10 p-0.5">
      {LANGS.map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          className={`min-h-11 min-w-11 px-2 rounded-md text-sm font-semibold ${
            lang === l ? "bg-road text-asphalt" : "text-white hover:bg-white/10"
          }`}
        >
          {t(`lang.${l}`)}
        </button>
      ))}
    </div>
  );
}
