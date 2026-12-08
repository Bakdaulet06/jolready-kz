import { NavLink } from "react-router-dom";
import { useT } from "../../i18n/useT.ts";
import Icon from "../ui/Icon.tsx";
import LangSwitch from "./LangSwitch.tsx";
import Logo from "./Logo.tsx";
import ResetButton from "./ResetButton.tsx";
import { NAV_ITEMS } from "./nav.ts";

const ITEM =
  "w-full text-left flex items-center gap-3 px-3 py-2.5 rounded border font-label text-label-md transition-colors duration-state-change";
const IDLE = "border-transparent text-light-on-surface-variant hover:bg-light-surface-container-low";
const ACTIVE = "bg-warning-container border-warning text-on-warning-container";

/** App-wide left sidebar (desktop), as in the design. On phones BottomTabs takes its place. */
export default function Sidebar() {
  const { t } = useT();
  return (
    <aside className="hidden md:flex w-56 shrink-0 h-screen sticky top-0 self-start border-r border-light-outline-variant bg-light-surface-container-lowest flex-col justify-between p-5">
      <div className="flex flex-col gap-6">
        <Logo />
        <nav aria-label={t("nav.label")} className="flex flex-col gap-1">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `${ITEM} ${isActive ? ACTIVE : IDLE}`}>
              <Icon name={item.icon} />
              <span>{t(item.key)}</span>
            </NavLink>
          ))}
        </nav>
      </div>
      <div className="pt-4 border-t border-light-outline-variant flex flex-col gap-3 px-2">
        <LangSwitch />
        <ResetButton />
      </div>
    </aside>
  );
}
