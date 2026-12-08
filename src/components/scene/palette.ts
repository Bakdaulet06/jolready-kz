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
} as const;

export const MONO = "JetBrains Mono, monospace";
