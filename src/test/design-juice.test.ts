import { beforeEach, describe, expect, it, vi } from "vitest";

import { playOfferCue, readOfferSoundPref, writeOfferSoundPref } from "@/lib/offer-sound";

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
