// «Поделиться ситуацией» (design tpl-builder-share): a modal with the scene's link and a copy button.
// Native <dialog> + showModal(): focus stays inside, Esc and the backdrop close it.
import { useEffect, useRef, useState } from "react";
import Icon from "../../components/ui/Icon.tsx";
import { useT } from "../../i18n/useT.ts";
import { shareUrl } from "../model/encode.ts";
import { matchPreset } from "../model/presets.ts";
import type { ConstructorScene } from "../model/scene.ts";
import { useJunctionText } from "../result/useJunctionText.ts";

type CopyState = "idle" | "copied" | "failed";

/** Where the app lives (origin + Vite base), so links work when it is served from a sub-path. */
const appBase = () => new URL(import.meta.env.BASE_URL, window.location.origin).href;

export default function ShareDialog({ scene, onClose }: { scene: ConstructorScene; onClose: () => void }) {
  const { t, pick, plural } = useT();
  const ref = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [copy, setCopy] = useState<CopyState>("idle");
  const url = shareUrl(scene, appBase());
  const name = matchPreset(scene)?.title;
  const junction = useJunctionText(scene);

  // No close() on cleanup: it would fire `close` → onClose (StrictMode runs effects twice). Unmounting removes it.
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  const doCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopy("copied");
    } catch {
      // No clipboard access (e.g. plain http): select the link so Ctrl+C works.
      input.current?.select();
      setCopy("failed");
    }
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby="share-title"
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current.close()}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded border border-light-outline-variant bg-light-surface-container-lowest p-0 backdrop:bg-light-on-surface/40"
    >
      <div className="p-6 flex flex-col gap-5">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-light-outline-variant">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded bg-warning-container border border-warning text-on-warning-container flex items-center justify-center shrink-0">
              <Icon name="share" size={20} />
            </div>
            <div className="flex flex-col">
              <h1 id="share-title" className="font-headline text-title-lg text-light-on-surface">
                {t("builder.share.title")}
              </h1>
              <span className="font-body text-body-sm text-light-on-surface-variant">
                {name ? pick(name) : junction} · {plural("builder.solve.participants", scene.participants.length)}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            aria-label={t("builder.share.close")}
            className="p-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low text-light-on-surface-variant"
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="share-url" className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">
            {t("builder.share.linkLabel")}
          </label>
          <div className="flex items-center gap-2">
            <input
              ref={input}
              id="share-url"
              type="text"
              readOnly
              value={url}
              onFocus={(e) => e.currentTarget.select()}
              className="flex-1 min-w-0 px-3 py-2.5 rounded border border-light-outline-variant bg-light-surface-container-low font-mono text-body-sm text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-warning"
            />
            <button
              type="button"
              onClick={doCopy}
              className={`px-4 py-2.5 rounded font-label text-label-md flex items-center gap-1.5 shrink-0 ${
                copy === "copied" ? "bg-success text-on-success" : "bg-warning text-on-warning"
              }`}
            >
              <Icon name={copy === "copied" ? "check" : "content_copy"} size={18} />
              <span>{copy === "copied" ? t("builder.share.copied") : t("builder.share.copy")}</span>
            </button>
          </div>
          <p className="font-body text-body-sm text-light-on-surface-variant">{t("builder.share.hint")}</p>
        </div>

        <div aria-live="polite">
          {copy === "copied" && (
            <div className="rounded border border-success bg-success-container px-3.5 py-2.5 flex items-center gap-2 text-on-success-container">
              <Icon name="check_circle" size={18} />
              <span className="font-label text-label-md">{t("builder.share.copiedBanner")}</span>
            </div>
          )}
          {copy === "failed" && (
            <div className="rounded border border-warning bg-warning-container px-3.5 py-2.5 flex items-center gap-2 text-on-warning-container">
              <Icon name="info" size={18} />
              <span className="font-label text-label-md">{t("builder.share.copyFailed")}</span>
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
