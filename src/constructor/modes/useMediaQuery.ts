import { useSyncExternalStore } from "react";

/** Live `matchMedia(query).matches` (false where matchMedia doesn't exist). */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      if (typeof window === "undefined" || !window.matchMedia) return () => {};
      const mq = window.matchMedia(query);
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    () => (typeof window !== "undefined" && !!window.matchMedia && window.matchMedia(query).matches),
    () => false,
  );
}

/** The constructor's three-zone desktop layout needs Tailwind's `lg` (1024 px); below it, the tabbed mobile layout. */
export const DESKTOP_QUERY = "(min-width: 1024px)";
