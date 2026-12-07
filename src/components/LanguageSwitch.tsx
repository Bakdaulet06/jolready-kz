import { useProgress } from "../ProgressContext.ts";
import { useT } from "../i18n/useT.ts";
import type { Lang } from "../types.ts";

const LANGS: Lang[] = ["ru", "kz"];

export default function LanguageSwitch() {
  const { setLang } = useProgress();
  const { t, lang } = useT();

  return (
    <div role="group" aria-label={t("lang.label")} className="flex gap-0.5 border border-line rounded-box p-0.5 text-[13px]">
      {LANGS.map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          className={`h-8 px-2.5 rounded-[6px] font-semibold ${lang === l ? "bg-ink text-white" : "text-muted hover:text-ink"}`}
        >
          {t(`lang.${l}`)}
        </button>
      ))}
    </div>
  );
}
