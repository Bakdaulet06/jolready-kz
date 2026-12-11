import { NavLink } from "react-router-dom";
import { useT } from "../../i18n/useT.ts";
import Icon from "../ui/Icon.tsx";
import LangSwitch from "./LangSwitch.tsx";
import Logo from "./Logo.tsx";
import ResetButton from "./ResetButton.tsx";
import { NAV_ITEMS } from "./nav.ts";

/** Phone top bar: the sidebar's logo, language switch and reset, which have no room in the tab bar. */
export function MobileTopBar() {
  return (
    <header className="md:hidden sticky top-0 z-20 px-4 py-3 border-b border-light-outline-variant bg-light-surface-container-lowest flex items-center justify-between gap-3">
      <Logo />
      <div className="flex items-center gap-4">
        <LangSwitch />
        <ResetButton compact />
      </div>
    </header>
  );
}

/** Phone bottom tab bar with the same sections as the sidebar. */
export default function BottomTabs() {
  const { t } = useT();
  return (
    <nav
      aria-label={t("nav.label")}
      className="md:hidden fixed bottom-0 inset-x-0 z-20 border-t border-light-outline-variant bg-light-surface-container-lowest grid gap-1 px-2 pt-1.5 pb-[max(6px,env(safe-area-inset-bottom))]"
      style={{ gridTemplateColumns: `repeat(${NAV_ITEMS.length}, minmax(0, 1fr))` }}
    >
      {NAV_ITEMS.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) =>
            `min-h-12 flex flex-col items-center justify-center gap-0.5 rounded border font-label text-label-sm transition-colors duration-state-change ${
              isActive
                ? "bg-warning-container border-warning text-on-warning-container"
                : "border-transparent text-light-on-surface-variant"
            }`
          }
        >
          <Icon name={item.icon} />
          <span className="truncate max-w-full">{t(item.key)}</span>
        </NavLink>
      ))}
    </nav>
  );
}
