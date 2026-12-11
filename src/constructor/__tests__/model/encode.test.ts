import { describe, expect, it } from "vitest";
import { decodeScene, encodeScene, SHARE_PARAM, shareUrl } from "../../model/encode.ts";
import { matchPreset, PRESETS, presetById } from "../../model/presets.ts";
import { canonical } from "../../model/scene.ts";
import { amb, car, light, main, mk, ped } from "../helpers.ts";

describe("share link encoding", () => {
  it.each(PRESETS.map((p) => [p.id, p.scene] as const))("round-trips preset %s", (_id, scene) => {
    const encoded = encodeScene(scene);
    expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(encoded.length).toBeLessThan(200);
    expect(decodeScene(encoded)).toEqual(canonical(scene));
  });

  it("keeps every field: T rotation, lanes, arrows, plates, sirens, pedestrians, ids and Cyrillic labels", () => {
    const scene = mk(
      [
        { id: "me", kind: "car", from: "S", lane: 2, maneuver: "uturn", isMe: true, label: "Я" },
        amb("B", "E", "left", false),
        amb("C", "W", "right", true),
        { id: "P1", kind: "pedestrian", crosswalk: "S", direction: "ccw" },
      ],
      {
        layout: { type: "T", rotation: 90, lanes: { S: 2, W: 3 } },
        approaches: { S: { ...light("red", "left"), crosswalk: true }, W: light("green", "right"), N: main(["N", "S"]) },
      },
    );
    expect(decodeScene(encodeScene(scene))).toEqual(canonical(scene));
  });

  it("returns null for garbage and tampered links, never throws", () => {
    expect(decodeScene(encodeScene(mk([car("A", "S"), car("B", "E"), ped("P", "S")])))).not.toBeNull();
    const bad = [
      "",
      "!!!",
      "a",
      "%%%",
      "/w", // base64 of invalid UTF-8
      btoaUrl("2|c01111||cS1sA"), // unknown version
      btoaUrl("1|c01111|Sq|cS1sA"), // unknown control
      btoaUrl("1|c01011||cS1sA"), // 0 lanes
      btoaUrl("1|c01111||cS1s!A"), // siren flag on a car
      btoaUrl("1|c01111|Sy,Sm|cS1sA"), // same approach twice
      btoaUrl("1|c01111||cS1sA,cE1"), // truncated participant
      btoaUrl("1|c01111||cS1sA~a b"), // id with a space
      btoaUrl("1|x"),
    ];
    for (const s of bad) {
      expect(() => decodeScene(s)).not.toThrow();
      expect(decodeScene(s), s).toBeNull();
    }
  });
});

function btoaUrl(text: string) {
  let bin = "";
  for (const b of new TextEncoder().encode(text)) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

describe("shareUrl", () => {
  it("opens the editor with the scene in ?s=, and the link decodes back to the scene", () => {
    for (const p of PRESETS) {
      const url = new URL(shareUrl(p.scene, "https://example.test/"));
      expect(url.pathname).toBe("/builder");
      expect(decodeScene(url.searchParams.get(SHARE_PARAM)!)).toEqual(canonical(p.scene));
    }
  });

  it("keeps the app's base path, with or without a trailing slash", () => {
    const scene = presetById("equal")!.scene;
    expect(shareUrl(scene, "https://example.test/app/")).toMatch(/^https:\/\/example\.test\/app\/builder\?s=/);
    expect(shareUrl(scene, "https://example.test/app")).toMatch(/^https:\/\/example\.test\/app\/builder\?s=/);
  });
});

describe("matchPreset", () => {
  it("finds each preset, also after a share round trip, and nothing for an edited scene", () => {
    for (const p of PRESETS) expect(matchPreset(decodeScene(encodeScene(p.scene))!)?.id).toBe(p.id);
    expect(matchPreset(mk([car("A", "S"), car("Z", "N")]))).toBeUndefined();
  });
});
