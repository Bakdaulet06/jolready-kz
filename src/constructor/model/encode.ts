// Share links: `/builder?s=<encoded>`. The scene is written as a short text, then UTF-8 → base64url.
//
// Text format, version 1 — four parts joined by "|":
//   1                      version
//   c01111                 layout: c = cross / t = T, rotation ÷ 90, incoming lanes N E S W (1–9)
//   SmSE,Nn#,WLgl          approaches: side + control + "#" if it has a crosswalk
//                          control: n none · m main [+ 2 sides of plate 7.13] · y yield · s stop
//                                   L + light (r/y/g) + arrow (- / l / r)
//   cS1l*A,eW1s!B~amb,pEcP participants: c car / e emergency / b bus / k scooter + from + lane + maneuver (s/l/r/u)
//                          + "*" (car, scooter: it's me) / "!" (emergency: siren on) + label [+ "~" + id if it differs]
//                          p pedestrian + crosswalk side + direction (c = cw / a = ccw) + id
//
// decodeScene treats its input as untrusted: it never throws and returns null for anything malformed.
// It checks the shape only; the meaning (lanes, signs…) is checked by validate() when solving.
import { ID_PATTERN } from "./validate.ts";
import {
  APPROACHES,
  SCENE_VERSION,
  canonical,
  type Approach,
  type ApproachConfig,
  type Control,
  type ConstructorScene,
  type Maneuver,
  type Participant,
} from "./scene.ts";

const MANEUVER_CODE: Record<Maneuver, string> = { straight: "s", left: "l", right: "r", uturn: "u" };
const CODE_MANEUVER: Record<string, Maneuver> = { s: "straight", l: "left", r: "right", u: "uturn" };
const LIGHT_CODE = { red: "r", yellow: "y", green: "g" } as const;
const CODE_LIGHT = { r: "red", y: "yellow", g: "green" } as const;

const digit = (n: number) => String(Math.min(9, Math.max(1, Math.round(n))));

function controlCode(c: Control): string {
  switch (c.kind) {
    case "none":
      return "n";
    case "sign":
      return c.sign === "main" ? `m${c.mainDirection?.join("") ?? ""}` : c.sign === "yield" ? "y" : "s";
    case "light":
      return `L${LIGHT_CODE[c.state]}${c.arrow ? c.arrow[0] : "-"}`;
  }
}

function participantCode(p: Participant): string {
  if (p.kind === "pedestrian") return `p${p.crosswalk}${p.direction === "cw" ? "c" : "a"}${p.id}`;
  const flag = p.kind === "car" || p.kind === "scooter" ? (p.isMe ? "*" : "") : p.kind === "emergency" && p.siren ? "!" : "";
  const id = p.id === p.label ? "" : `~${p.id}`;
  return `${KIND_CODE[p.kind]}${p.from}${digit(p.lane)}${MANEUVER_CODE[p.maneuver]}${flag}${p.label}${id}`;
}

const KIND_CODE = { car: "c", emergency: "e", bus: "b", scooter: "k" } as const;

export function encodeScene(scene: ConstructorScene): string {
  const s = canonical(scene);
  const layout = `${s.layout.type === "cross" ? "c" : "t"}${s.layout.rotation / 90}${APPROACHES.map((a) => digit(s.layout.lanes[a] ?? 1)).join("")}`;
  const approaches = APPROACHES.flatMap((a) => {
    const cfg = s.approaches[a];
    return cfg ? [`${a}${controlCode(cfg.control)}${cfg.crosswalk ? "#" : ""}`] : [];
  }).join(",");
  const participants = s.participants.map(participantCode).join(",");
  return toBase64Url(new TextEncoder().encode([SCENE_VERSION, layout, approaches, participants].join("|")));
}

export function decodeScene(encoded: string): ConstructorScene | null {
  try {
    const bytes = fromBase64Url(encoded);
    if (!bytes) return null;
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    const parts = text.split("|");
    if (parts.length !== 4 || parts[0] !== String(SCENE_VERSION)) return null;

    const lm = /^([ct])([0-3])([1-9]{4})$/.exec(parts[1]);
    if (!lm) return null;
    const lanes: Partial<Record<Approach, number>> = {};
    APPROACHES.forEach((a, i) => {
      const n = Number(lm[3][i]);
      if (n !== 1) lanes[a] = n;
    });

    const approaches: Partial<Record<Approach, ApproachConfig>> = {};
    for (const token of split(parts[2])) {
      const m = /^([NESW])(n|m(?:[NESW]{2})?|y|s|L[ryg][-lr])(#?)$/.exec(token);
      if (!m) return null;
      const side = m[1] as Approach;
      if (approaches[side]) return null;
      const control = parseControl(m[2]);
      approaches[side] = m[3] ? { control, crosswalk: true } : { control };
    }

    const participants: Participant[] = [];
    for (const token of split(parts[3])) {
      const p = parseParticipant(token);
      if (!p) return null;
      participants.push(p);
    }

    return {
      version: SCENE_VERSION,
      layout: { type: lm[1] === "c" ? "cross" : "T", rotation: (Number(lm[2]) * 90) as 0 | 90 | 180 | 270, lanes },
      approaches,
      participants,
    };
  } catch {
    return null;
  }
}

/** Query parameter that carries a shared scene. */
export const SHARE_PARAM = "s";

/**
 * The link that opens `scene` in the editor. `appBase` is where the app lives, e.g. "https://host/" or
 * "https://host/sub/" (origin + Vite's BASE_URL); a missing trailing slash is added.
 */
export function shareUrl(scene: ConstructorScene, appBase: string): string {
  const base = appBase.endsWith("/") ? appBase : `${appBase}/`;
  return `${base}builder?${SHARE_PARAM}=${encodeScene(scene)}`;
}

const split = (s: string) => (s === "" ? [] : s.split(","));

function parseControl(code: string): Control {
  if (code === "n") return { kind: "none" };
  if (code === "y") return { kind: "sign", sign: "yield" };
  if (code === "s") return { kind: "sign", sign: "stop" };
  if (code[0] === "m") return code.length === 3 ? { kind: "sign", sign: "main", mainDirection: [code[1] as Approach, code[2] as Approach] } : { kind: "sign", sign: "main" };
  const state = CODE_LIGHT[code[1] as keyof typeof CODE_LIGHT];
  return code[2] === "-" ? { kind: "light", state } : { kind: "light", state, arrow: code[2] === "l" ? "left" : "right" };
}

function parseParticipant(token: string): Participant | null {
  const ped = /^p([NESW])([ca])(.+)$/.exec(token);
  if (ped) {
    if (!ID_PATTERN.test(ped[3])) return null;
    return { id: ped[3], kind: "pedestrian", crosswalk: ped[1] as Approach, direction: ped[2] === "c" ? "cw" : "ccw" };
  }
  const m = /^([cebk])([NESW])([1-9])([slru])([*!]?)([^~]+)(?:~(.+))?$/.exec(token);
  if (!m) return null;
  const [, kind, from, lane, man, flag, label, id = label] = m;
  if (!ID_PATTERN.test(label) || !ID_PATTERN.test(id)) return null;
  const base = { id, from: from as Approach, lane: Number(lane), maneuver: CODE_MANEUVER[man], label };
  if (kind === "c" || kind === "k") {
    if (flag === "!") return null;
    const k = kind === "c" ? "car" : "scooter";
    return flag === "*" ? { ...base, kind: k, isMe: true } : { ...base, kind: k };
  }
  if (kind === "b") return flag === "" ? { ...base, kind: "bus" } : null;
  if (flag === "*") return null;
  return { ...base, kind: "emergency", siren: flag === "!" };
}

function toBase64Url(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(s: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]+$/.test(s) || s.length % 4 === 1) return null;
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (s.length % 4)) % 4);
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}
