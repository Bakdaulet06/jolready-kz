import { Link, NavLink, useLocation } from "react-router-dom";
import { useT } from "../i18n/useT.ts";
import LanguageSwitch from "./LanguageSwitch.tsx";

/** "Все ситуации" is active only on the list; everything else (lessons, quizzes, single scenarios) belongs to "Путь". */
const NAV = [
  { to: "/", key: "nav.path", isActive: (path: string) => !path.startsWith("/scenarios") },
  { to: "/scenarios", key: "nav.allScenarios", isActive: (path: string) => path.startsWith("/scenarios") },
];

function Nav({ className }: { className: string }) {
  const { t } = useT();
  const { pathname } = useLocation();
  return (
    <nav className={`gap-6 text-sm ${className}`}>
      {NAV.map((item) => {
        const active = item.isActive(pathname);
        return (
          <Link
            key={item.to}
            to={item.to}
            aria-current={active ? "page" : undefined}
            className={`border-b-2 ${active ? "text-ink border-ink" : "text-muted border-transparent hover:text-ink"}`}
          >
            {t(item.key)}
          </Link>
        );
      })}
    </nav>
  );
}

export default function Header() {
  const { t } = useT();
  return (
    <header className="border-b border-line">
      <div className="mx-auto max-w-[1040px] px-4 sm:px-7 h-[52px] sm:h-[60px] flex items-center gap-8">
        <NavLink to="/" className="font-extrabold text-[17px] tracking-[-0.2px] flex items-center gap-2">
          <i className="block w-2.5 h-2.5 bg-accent" aria-hidden />
          {t("app.name")}
        </NavLink>
        {/* Desktop: nav inline; links stretch to the header's full height so the underline sits on the border. */}
        <Nav className="hidden sm:flex self-stretch [&>a]:flex [&>a]:items-center" />
        <div className="ml-auto">
          <LanguageSwitch />
        </div>
      </div>
      {/* Phone: nav on its own row under the logo. */}
      <Nav className="flex sm:hidden px-4 [&>a]:pb-2.5" />
    </header>
  );
}
