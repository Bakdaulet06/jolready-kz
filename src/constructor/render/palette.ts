// Constructor canvas colours from design v3 (tpl-builder*). SVG fills can't use Tailwind classes,
// so this is the one place the canvas's hex values live.
export const CANVAS = {
  ground: "#EAE7E1",
  block: "#F3F1ED",
  road: "#475569",
  marking: "#F8FAFC",
  stopLine: "#FFFFFF",
  ink: "#1C1917",
  muted: "#57534E",
  car: "#FFFFFF",
  me: "#FEF3C7",
  emergency: "#DBEAFE",
  sirenRed: "#DC2626",
  sirenBlue: "#2563EB",
  sirenOff: "#A8A29E",
  /** Selection and calm highlights (warning family). */
  accent: "#B45309",
  accentSoft: "#FEF3C7",
  path: "#E2E8F0",
  pathSelected: "#FBBF24",
  plusStroke: "#78716C",
  hintStroke: "#E7E5E4",
  signRed: "#B91C1C",
  lampOff: "#44403C",
  lampRed: "#DC2626",
  lampYellow: "#FACC15",
  lampGreen: "#15803D",
  white: "#FFFFFF",
} as const;

export const MONO = "JetBrains Mono, monospace";
export const HEADLINE = "Onest, sans-serif";
