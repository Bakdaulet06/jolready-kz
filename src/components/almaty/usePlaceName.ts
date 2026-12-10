import type { AlmatyScenario } from "../../types.ts";
import { useT } from "../../i18n/useT.ts";
import { hotspotById } from "../../data/index.ts";

/** Where a situation happens: its own place, else its hotspot's name ("" if neither). */
export function usePlaceName(scenario: AlmatyScenario | undefined): string {
  const { pick } = useT();
  return pick(scenario?.place) || pick(hotspotById(scenario?.hotspotId)?.name);
}
