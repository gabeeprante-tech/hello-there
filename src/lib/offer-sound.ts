export const OFFER_SOUND_KEY = "minely-offer-sound";

export function readOfferSoundPref(): boolean {
  try {
    return localStorage.getItem(OFFER_SOUND_KEY) === "on";
  } catch {
    return false;
  }
}

export function writeOfferSoundPref(enabled: boolean): void {
  try {
    localStorage.setItem(OFFER_SOUND_KEY, enabled ? "on" : "off");
  } catch {
    /* Preference stays off when storage is unavailable. */
  }
}

export function playOfferCue(hot: boolean, enabled = readOfferSoundPref()): void {
  if (!enabled) return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;
  const ctx = new AudioCtx();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const now = ctx.currentTime;
  osc.type = "sine";
  osc.frequency.setValueAtTime(hot ? 740 : 520, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(hot ? 0.045 : 0.028, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + (hot ? 0.16 : 0.09));
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + (hot ? 0.18 : 0.1));
  osc.onended = () => {
    void ctx.close();
  };
}
