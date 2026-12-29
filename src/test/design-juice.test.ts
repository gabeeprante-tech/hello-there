import { beforeEach, describe, expect, it, vi } from "vitest";

import { demoStepLabel, demoStepTime } from "@/lib/demo-progress";
import { playOfferCue, readOfferSoundPref, writeOfferSoundPref } from "@/lib/offer-sound";

describe("demo progress", () => {
  it("formats the step counter and maps a step onto the snap time", () => {
    expect(demoStepLabel(0, 8)).toBe("00/08");
    expect(demoStepLabel(2, 8)).toBe("02/08");
    expect(demoStepLabel(9, 8)).toBe("08/08");
    expect(demoStepTime(0, [480, 1050])).toBe(0);
    expect(demoStepTime(2, [480, 1050])).toBe(1050);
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
