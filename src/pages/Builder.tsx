import { useT } from "../i18n/useT.ts";

/** Конструктор (design tpl-builder): placeholder until the builder's own design exists. */
export default function Builder() {
  const { t } = useT();
  return (
    <div className="max-w-4xl w-full mx-auto px-4 md:px-8 py-8 flex flex-col gap-6">
      <header className="flex flex-col gap-1 pb-5 border-b border-light-outline-variant">
        <h1 className="font-headline text-headline-lg text-light-on-surface">{t("pages.builder")}</h1>
        <p className="font-body text-body-md text-light-on-surface-variant">{t("builder.subtitle")}</p>
      </header>
      <div className="p-8 rounded border border-light-outline-variant bg-light-surface-container-low flex flex-col items-start gap-3">
        <span className="px-2.5 py-1 rounded border border-warning bg-warning-container text-on-warning-container font-label text-label-sm">
          {t("builder.badge")}
        </span>
        <h2 className="font-headline text-headline-md text-light-on-surface">{t("builder.title")}</h2>
        <ul className="font-body text-body-md text-light-on-surface-variant list-disc pl-5 flex flex-col gap-1">
          {["item1", "item2", "item3", "item4"].map((k) => (
            <li key={k}>{t(`builder.${k}`)}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
