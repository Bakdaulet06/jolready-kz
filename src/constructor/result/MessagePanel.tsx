// Calm message panel for a scene that can't be solved (design tpl-builder-cases): deadlock, invalid, unsupported.
// Never red: a warning-tone card with what happened, then «Что можно сделать».
import Icon from "../../components/ui/Icon.tsx";
import { useT } from "../../i18n/useT.ts";
import type { L10n } from "../../types.ts";
import type { SolveResult } from "../solver/types.ts";

type Failure = Exclude<SolveResult, { ok: true }>;

const ICON: Record<Failure["kind"], string> = { deadlock: "sync_problem", invalid: "info", unsupported: "build_circle" };

export default function MessagePanel({ result, onEdit }: { result: Failure; onEdit: () => void }) {
  const { t, pick } = useT();
  const title: L10n | null = result.kind === "invalid" ? null : result.title;
  const messages: L10n[] = result.kind === "invalid" ? result.problems.map((p) => p.message) : [result.message];
  const hints: L10n[] = result.kind === "invalid" ? result.problems.map((p) => p.hint) : [result.hint];
  const uniqueHints = hints.filter((h, i) => hints.findIndex((x) => x.ru === h.ru) === i);

  return (
    <aside className="w-full lg:w-[340px] shrink-0 rounded border border-light-outline-variant bg-light-surface-container-lowest p-4 flex flex-col gap-4" aria-live="polite">
      <div className="rounded border border-warning bg-warning-container p-4 flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <Icon name={ICON[result.kind]} size={20} className="text-on-warning-container" />
          <h2 className="font-headline text-title-md text-on-warning-container">{title ? pick(title) : t("builder.solve.invalidTitle")}</h2>
        </div>
        {messages.map((m) => (
          <p key={m.ru} className="font-body text-body-md text-on-warning-container">
            {pick(m)}
          </p>
        ))}
      </div>

      <div className="rounded border border-light-outline-variant bg-light-surface-container-low p-3.5 flex flex-col gap-1.5">
        <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">{t("builder.solve.whatToDo")}</span>
        {uniqueHints.map((h) => (
          <p key={h.ru} className="font-body text-body-sm text-light-on-surface">
            {pick(h)}
          </p>
        ))}
      </div>

      <button
        type="button"
        onClick={onEdit}
        className="w-full py-2.5 px-4 rounded border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low font-label text-label-md text-light-on-surface flex items-center justify-center gap-1.5"
      >
        <Icon name="edit" size={18} />
        <span>{t("builder.solve.edit")}</span>
      </button>
    </aside>
  );
}
