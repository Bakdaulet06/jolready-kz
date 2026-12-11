/** The app sections (design sidebar). Shared by Sidebar and BottomTabs. */
export type NavItem = { to: string; key: string; icon: string; end?: boolean };

export const NAV_ITEMS: NavItem[] = [
  { to: "/", key: "nav.home", icon: "dashboard", end: true },
  { to: "/lessons", key: "nav.lessons", icon: "school" },
  { to: "/situations", key: "nav.situations", icon: "alt_route" },
  { to: "/builder", key: "nav.builder", icon: "edit_road" },
  { to: "/almaty", key: "nav.almaty", icon: "location_city" },
  { to: "/ref", key: "nav.ref", icon: "menu_book" },
];
