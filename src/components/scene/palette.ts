// Scene colours from design v3 (the flat road pictures in tpl-l221 … tpl-l227).
// SVG fills can't use Tailwind classes, so this is the one place the scene's hex values live.
export const SCENE = {
  ground: "#F8FAFC",
  road: "#334155",
  marking: "#E2E8F0",
  ink: "#0F172A",
  car: "#FFFFFF",
  windscreen: "#CBD5E1",
  player: "#FEF08A",
  playerStroke: "#CA8A04",
  playerText: "#713F12",
  /** Right answer: routes, flash, chosen lane (the success token). */
  ok: "#15803D",
  /** Wrong answer / violator (design red). */
  bad: "#DC2626",
  badFill: "#FEE2E2",
  yellow: "#FACC15",
  lampOff: "#475569",
  green: "#16A34A",
  white: "#FFFFFF",
  // Almaty elements (design tpl-almaty-situation / tpl-almaty-scooters-task).
  /** Bus: teal body, dark-teal outline and text. */
  bus: "#CCFBF1",
  busStroke: "#006A61",
  busText: "#134E4A",
  /** BRT lane: darker than the road, solid yellow edge, yellow «A · BRT». */
  brt: "#1E293B",
  brtLine: "#FBBF24",
  /** Bike lane / bike path: pale green with a green edge. */
  bike: "#DCFCE7",
  bikeStroke: "#15803D",
  /** Sidewalk strip beside the road. */
  sidewalk: "#E2E8F0",
  sidewalkStroke: "#CBD5E1",
} as const;

/** Hotspot markers on the city map (design tpl-almaty-map): the top place red, the rest accent. */
export const HOTSPOT = {
  top: "#B91C1C",
  topHalo: "#FEE2E2",
  other: "#B45309",
  otherHalo: "#FEF3C7",
  ring: "#FFFFFF",
} as const;

export const MONO = "JetBrains Mono, monospace";
