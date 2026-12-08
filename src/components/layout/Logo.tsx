import { Link } from "react-router-dom";
import { useT } from "../../i18n/useT.ts";
import Icon from "../ui/Icon.tsx";

/** Brand mark from the top of the design sidebar; links home. */
export default function Logo() {
  const { t } = useT();
  return (
    <Link to="/" className="flex items-center gap-2.5 px-2 text-left">
      <span className="w-8 h-8 rounded bg-light-on-surface text-light-surface-container-lowest flex items-center justify-center shrink-0">
        <Icon name="traffic" size={18} />
      </span>
      <span className="font-headline text-title-md text-light-on-surface">{t("app.name")}</span>
    </Link>
  );
}
