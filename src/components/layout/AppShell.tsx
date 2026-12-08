import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar.tsx";
import BottomTabs, { MobileTopBar } from "./BottomTabs.tsx";

/** Sidebar + page area (design body). Phones: top bar + content + bottom tabs. */
export default function AppShell() {
  return (
    <div className="min-h-screen flex">
      <Sidebar />
      <div className="flex-1 min-w-0 flex flex-col pb-20 md:pb-0">
        <MobileTopBar />
        <Outlet />
      </div>
      <BottomTabs />
    </div>
  );
}
