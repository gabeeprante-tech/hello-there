import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  DEMO_CREATIVES,
  cardCreativeSrc,
  nextDemoCreative,
  shuffleCreatives,
} from "@/lib/demo-creatives";
import { playOfferCue, readOfferSoundPref, writeOfferSoundPref } from "@/lib/offer-sound";

describe("demo creative pool", () => {
  it("cycles ten niches without repeating the previous niche or an on-screen image", () => {
    const deck = shuffleCreatives(DEMO_CREATIVES, () => 0.2);
    expect(deck).toHaveLength(10);
    const visible: string[] = [];
    let cursor = 0;
    let previous: string | null = null;
    const niches: string[] = [];
    for (let step = 0; step < 8; step += 1) {
      const picked = nextDemoCreative(deck, cursor, visible, previous);
      expect(picked).not.toBeNull();
      expect(picked?.creative.niche).not.toBe(previous);
      expect(visible).not.toContain(picked?.creative.image);
      niches.push(picked!.creative.niche);
      visible.push(picked!.creative.image);
      if (visible.length > 4) visible.shift();
      previous = picked!.creative.niche;
      cursor = picked!.cursor;
    }
    expect(new Set(niches).size).toBe(8);
  });

  it("points floating cards at the 384px creatives", () => {
    expect(cardCreativeSrc("/feed-preview/ugc-pets.webp")).toBe("/feed-preview/card-ugc-pets.webp");
  });

  it("skips a creative that has not decoded yet", () => {
    const deck = shuffleCreatives(DEMO_CREATIVES, () => 0.2);
    const blocked = deck[0]!.image;
    const picked = nextDemoCreative(deck, 0, [], null, (image) => image !== blocked);
    expect(picked?.creative.image).not.toBe(blocked);
  });
});

describe("offer sound preference", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("stays off until the user turns it on", () => {
    expect(readOfferSoundPref()).toBe(false);
    const AudioContext = vi.fn();
    vi.stubGlobal("AudioContext", AudioContext);
    playOfferCue(true);
    expect(AudioContext).not.toHaveBeenCalled();
    writeOfferSoundPref(true);
    expect(readOfferSoundPref()).toBe(true);
    vi.unstubAllGlobals();
  });
});
