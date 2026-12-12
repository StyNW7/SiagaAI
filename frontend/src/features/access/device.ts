/**
 * Device capabilities used by Mode Disabilitas: speech, vibration, phone/WhatsApp hand-off,
 * a fresh location fix and photo compression. Every helper degrades gracefully — support
 * depends on the device, browser and permissions (proposal §5.6), so the UI must always
 * show a visible text alternative.
 */
import { getLang } from '@/lib/i18n';

/* ── Capabilities ───────────────────────────────────────────────────────── */

export const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window;
export const canVibrate = () => typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
export const canNotify = () => typeof Notification !== 'undefined';
export const canLocate = () => typeof navigator !== 'undefined' && 'geolocation' in navigator;

/**
 * Browsers only allow speech, sound and vibration after the user has interacted with the page
 * (tap/click/key). An alert that opens on its own must ask for one tap before it can be heard/felt.
 * Browsers without the User Activation API are assumed to allow it.
 */
export function hasUserActivation() {
  if (typeof navigator === 'undefined') return true;
  const ua = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation;
  return ua ? ua.hasBeenActive : true;
}

/* ── Attention tone ─────────────────────────────────────────────────────── */

let audioCtx: AudioContext | null = null;

/** A short, loud two-tone chime that grabs attention before speech starts. Never the only cue. */
export function playAlarmTone(cycles = 3) {
  try {
    const Ctx = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    audioCtx ??= new Ctx();
    const ctx = audioCtx;
    void ctx.resume();
    const t0 = ctx.currentTime + 0.02;
    for (let i = 0; i < cycles * 2; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = i % 2 ? 660 : 880;
      const start = t0 + i * 0.2;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.18, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.18);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.2);
    }
  } catch {
    /* audio unavailable */
  }
}

/* ── Speech ─────────────────────────────────────────────────────────────── */

function pickVoice(lang: string): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  const base = lang.slice(0, 2);
  return (
    voices.find((v) => v.lang.replace('_', '-').toLowerCase() === lang.toLowerCase()) ??
    voices.find((v) => v.lang.toLowerCase().startsWith(base))
  );
}

// Some engines load voices lazily; warm the list once.
if (canSpeak()) {
  try {
    window.speechSynthesis.getVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', () => window.speechSynthesis.getVoices());
  } catch {
    /* ignore */
  }
}

let speechToken = 0;

/**
 * Speaks the given lines in order. Resolves when finished or cancelled.
 * `onLine(i)` fires as each line starts — used to highlight the step being read.
 */
export function speak(
  lines: string | string[],
  opts: { rate?: number; onLine?: (i: number) => void; onEnd?: () => void } = {},
): Promise<void> {
  if (!canSpeak()) return Promise.resolve();
  const synth = window.speechSynthesis;
  synth.cancel();
  const token = ++speechToken;
  const list = (Array.isArray(lines) ? lines : [lines]).map((l) => l.trim()).filter(Boolean);
  const lang = getLang() === 'en' ? 'en-US' : 'id-ID';
  const voice = pickVoice(lang);
  return new Promise((resolve) => {
    let i = 0;
    const next = () => {
      if (token !== speechToken || i >= list.length) {
        if (token === speechToken) opts.onEnd?.();
        resolve();
        return;
      }
      const u = new SpeechSynthesisUtterance(list[i]);
      u.lang = lang;
      if (voice) u.voice = voice;
      u.rate = opts.rate ?? 0.95;
      u.pitch = 1;
      const idx = i;
      u.onstart = () => token === speechToken && opts.onLine?.(idx);
      u.onend = () => {
        i += 1;
        // A short pause between lines makes instructions easier to follow.
        setTimeout(next, 280);
      };
      u.onerror = () => {
        i += 1;
        next();
      };
      synth.speak(u);
    };
    next();
  });
}

export function stopSpeaking() {
  speechToken += 1;
  if (canSpeak()) window.speechSynthesis.cancel();
}

/* ── Vibration ──────────────────────────────────────────────────────────── */

export const ALARM_PATTERN = [700, 250, 700, 250, 700];

export function vibrate(pattern: number | number[] = ALARM_PATTERN) {
  if (!canVibrate()) return false;
  try {
    return navigator.vibrate(pattern);
  } catch {
    return false;
  }
}

export const stopVibration = () => canVibrate() && navigator.vibrate(0);

/* ── Phone & WhatsApp ───────────────────────────────────────────────────── */

/** Normalises an Indonesian phone number to international digits (08xx → 628xx). */
export function normalizePhone(raw: string): string {
  let d = raw.replace(/[^\d+]/g, '');
  if (d.startsWith('+')) d = d.slice(1);
  if (d.startsWith('00')) d = d.slice(2);
  if (d.startsWith('0')) d = `62${d.slice(1)}`;
  else if (d.startsWith('8')) d = `62${d}`;
  return d.replace(/\D/g, '');
}

export const isValidPhone = (raw: string) => {
  const d = normalizePhone(raw);
  return d.length >= 9 && d.length <= 15;
};

/** Human-friendly display: 0812-3456-7890. */
export function formatPhone(raw: string): string {
  const d = normalizePhone(raw);
  const local = d.startsWith('62') ? `0${d.slice(2)}` : d;
  return local.replace(/^(\d{4})(\d{4})(\d+)$/, '$1-$2-$3');
}

export const telHref = (raw: string) => `tel:${raw.startsWith('+') ? raw : `+${normalizePhone(raw)}`}`;
export const smsHref = (raw: string, text: string) =>
  `sms:+${normalizePhone(raw)}?body=${encodeURIComponent(text)}`;
export const waHref = (raw: string | null, text: string) =>
  raw
    ? `https://wa.me/${normalizePhone(raw)}?text=${encodeURIComponent(text)}`
    : `https://wa.me/?text=${encodeURIComponent(text)}`;

export const mapsLink = (lat: number, lon: number) =>
  `https://maps.google.com/?q=${lat.toFixed(5)},${lon.toFixed(5)}`;

/** Opens an external link (WhatsApp, maps) in a new tab, or hands `tel:`/`sms:` to the OS. */
export function openExternal(href: string) {
  if (/^(tel|sms):/.test(href)) window.location.href = href;
  else window.open(href, '_blank', 'noopener,noreferrer');
}

/* ── Location ───────────────────────────────────────────────────────────── */

export interface Fix {
  lat: number;
  lon: number;
  accuracyM?: number;
  precise: boolean;
}

/**
 * Tries a fresh GPS fix (user-initiated, used only for the message the user sends);
 * falls back to the active location when GPS is unavailable, denied or slow.
 */
export function freshFix(fallback: { lat: number; lon: number }, timeoutMs = 5000): Promise<Fix> {
  return new Promise((resolve) => {
    const fb = () => resolve({ lat: fallback.lat, lon: fallback.lon, precise: false });
    if (!canLocate()) return fb();
    const timer = setTimeout(fb, timeoutMs + 400);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        clearTimeout(timer);
        resolve({
          lat: p.coords.latitude,
          lon: p.coords.longitude,
          accuracyM: Math.round(p.coords.accuracy),
          precise: true,
        });
      },
      () => {
        clearTimeout(timer);
        fb();
      },
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 60_000 },
    );
  });
}

/* ── Photo ──────────────────────────────────────────────────────────────── */

/** Center-crops and compresses an image to a small square JPEG data URL (on device; EXIF is dropped). */
export function compressPhoto(file: File, size = 192): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const s = Math.min(img.naturalWidth, img.naturalHeight);
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('canvas'));
      ctx.drawImage(
        img,
        (img.naturalWidth - s) / 2,
        (img.naturalHeight - s) / 2,
        s,
        s,
        0,
        0,
        size,
        size,
      );
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.78));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('image'));
    };
    img.src = url;
  });
}
