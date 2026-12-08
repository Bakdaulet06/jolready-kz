import { useState } from "react";
import type { TheoryCard, TheoryStep as Step } from "../../../types.ts";
import { useT } from "../../../i18n/useT.ts";
import SceneRenderer from "../../scene/SceneRenderer.tsx";
import Button from "../../ui/Button.tsx";
import Tag from "../../ui/Tag.tsx";
import type { StepProps } from "./common.tsx";

const IMAGE_FILE = /\.(svg|png|jpe?g|webp)$/i;

/** Theory cards (design tpl-l221): pills to switch, a picture on the left, text + "Главное запомнить". */
export default function TheoryStep({ step, frame, complete, onNext }: StepProps<Step>) {
  const { t, pick } = useT();
  const [index, setIndex] = useState(0);
  const cards = step.cards;
  const card = cards[index];
  const last = index >= cards.length - 1;

  const finish = () => {
    complete();
    onNext();
  };

  return frame({
    action: (
      <Button size="md" onClick={finish}>
        {t("steps.theory.toTasks")}
      </Button>
    ),
    meta: cards.length > 0 && t("steps.theory.card", { n: index + 1, total: cards.length }),
    children: (
      <div className="flex flex-col gap-6">
        {cards.length > 1 && (
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label={t("steps.theory.cards")}>
            {cards.map((c, i) => (
              <button
                key={i}
                type="button"
                role="tab"
                aria-selected={i === index}
                onClick={() => setIndex(i)}
                className={`px-3 py-1.5 rounded border font-label text-label-sm transition-colors duration-state-change ${
                  i === index
                    ? "border-warning bg-warning-container text-on-warning-container"
                    : "border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:bg-light-surface-container-low"
                }`}
              >
                {i + 1}. {pick(c.title)}
              </button>
            ))}
          </div>
        )}

        {card && <Card card={card} />}

        {last && step.keyPoints.length > 0 && (
          <div className="p-4 rounded border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-1.5">
            <span className="font-label text-label-sm text-light-on-surface">{t("steps.theory.takeaway")}</span>
            <ul className="list-disc pl-5 font-body text-body-sm text-light-on-surface-variant flex flex-col gap-1">
              {step.keyPoints.map((p, i) => (
                <li key={i}>{pick(p)}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex items-center justify-between pt-2">
          <Button variant="secondary" size="md" onClick={() => setIndex((i) => i - 1)} disabled={index === 0}>
            {t("steps.theory.back")}
          </Button>
          <Button size="md" onClick={last ? finish : () => setIndex((i) => i + 1)}>
            {last ? t("steps.theory.toTasks") : t("steps.theory.nextCard")}
          </Button>
        </div>
      </div>
    ),
  });
}

function Card({ card }: { card: TheoryCard }) {
  const { t, pick } = useT();
  const title = pick(card.title);
  const visual = card.scene ? (
    <SceneRenderer scene={card.scene} label={title} />
  ) : card.image && IMAGE_FILE.test(card.image) ? (
    <img src={`${import.meta.env.BASE_URL}${card.image.replace(/^\//, "")}`} alt={title} className="w-full max-w-[240px]" />
  ) : card.image ? (
    <p className="font-body text-body-sm text-light-on-surface-variant text-center">{t("steps.theory.image", { text: card.image })}</p>
  ) : null;

  return (
    <div className="rounded border border-light-outline-variant bg-light-surface-container-lowest p-6 flex flex-col gap-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          {card.rule && <span className="font-mono text-label-sm text-light-on-surface-variant">{card.rule}</span>}
          <h2 className="font-headline text-headline-md text-light-on-surface">{title}</h2>
        </div>
        <Tag>{t("steps.theory.tag")}</Tag>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        {visual && (
          <div className="md:col-span-5 rounded border border-light-outline-variant bg-light-surface-container-low p-4 flex items-center justify-center">
            <div className="w-full max-w-[280px]">{visual}</div>
          </div>
        )}
        <div className={`${visual ? "md:col-span-7" : "md:col-span-12"} flex flex-col gap-4`}>
          <p className="font-body text-body-md text-light-on-surface leading-relaxed whitespace-pre-line">{pick(card.text)}</p>
          {card.takeaway && (
            <div className="p-4 rounded border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-1.5">
              <span className="font-label text-label-sm text-light-on-surface">{t("steps.theory.takeaway")}</span>
              <p className="font-body text-body-sm text-light-on-surface-variant">{pick(card.takeaway)}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
