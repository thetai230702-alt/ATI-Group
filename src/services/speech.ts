/**
 * Shared Web Speech helpers.
 * iOS Safari can retain a stale voice/audio route after a Bluetooth route change.
 * On iOS we intentionally do not pin a SpeechSynthesisVoice object: Safari should
 * resolve the requested locale against its current system audio route instead.
 */
export type SpeechLocale = "en-US" | "en-GB" | "vi-VN";

export function isIOSWebKit(): boolean {
  if (typeof navigator === "undefined") return false;
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

export function refreshSpeechVoices(): SpeechSynthesisVoice[] {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return [];
  // getVoices() may initially be empty; callers should also listen for voiceschanged.
  return window.speechSynthesis.getVoices();
}

export function findSpeechVoice(
  voices: SpeechSynthesisVoice[],
  locale: SpeechLocale
): SpeechSynthesisVoice | null {
  // Do not hold on to a voice instance across Bluetooth route changes on iOS.
  if (isIOSWebKit()) return null;
  const normalized = locale.toLowerCase();
  return (
    voices.find((voice) => voice.lang.toLowerCase() === normalized) ||
    voices.find((voice) => voice.lang.toLowerCase().startsWith(normalized.slice(0, 2))) ||
    null
  );
}

export function createSpeechUtterance(
  text: string,
  options: { lang?: SpeechLocale; rate?: number; pitch?: number; volume?: number } = {}
): SpeechSynthesisUtterance {
  const utterance = new SpeechSynthesisUtterance(text);
  const lang = options.lang ?? "en-US";
  utterance.lang = lang;
  utterance.rate = options.rate ?? 1;
  utterance.pitch = options.pitch ?? 1;
  utterance.volume = options.volume ?? 1;
  const voice = findSpeechVoice(refreshSpeechVoices(), lang);
  if (voice) utterance.voice = voice;
  return utterance;
}

/** Call at the start of a new playback session, preferably from the user's click. */
export function resetSpeechEngine(): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  synth.resume();
  refreshSpeechVoices();
}

/** One-shot speech. Invoke directly from a user interaction where possible. */
export function speakText(
  text: string,
  options: { lang?: SpeechLocale; rate?: number; pitch?: number; volume?: number } = {}
): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window) || !text.trim()) return;
  resetSpeechEngine();
  window.speechSynthesis.speak(createSpeechUtterance(text.trim(), options));
}
