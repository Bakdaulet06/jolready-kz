import type { Lang } from "../../types.ts";
import { useT } from "../../i18n/useT.ts";
import { useProgress } from "../../ProgressContext.ts";

const LANGS: Lang[] = ["ru", "kz"];

/** РУС | ҚАЗ switch from the bottom of the design sidebar. */
export default function LangSwitch() {
  const { t } = useT();
  const { lang, setLang } = useProgress();
  return (
    <div className="flex items-center gap-2 font-label text-label-sm" role="group" aria-label={t("lang.label")}>
      {LANGS.map((l, i) => (
        <span key={l} className="contents">
          {i > 0 && <span className="text-light-outline-variant">|</span>}
          <button
            type="button"
            onClick={() => setLang(l)}
            aria-pressed={lang === l}
            className={
              lang === l
                ? "text-light-on-surface underline underline-offset-4"
                : "text-light-on-surface-variant hover:text-light-on-surface"
            }
          >
            {t(`lang.${l}`)}
          </button>
        </span>
      ))}
    </div>
  );
}
