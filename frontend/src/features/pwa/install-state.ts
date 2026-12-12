/**
 * Install state (tiny, imported at startup from main.tsx): captures `beforeinstallprompt`
 * before any page renders, tracks installation and detects the visitor's platform.
 */
import { useSyncExternalStore } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/* ── Global install state ─────────────────────────────────────────────── */

const INSTALLED_KEY = 'siaga.install.installedAt';

let deferred: BeforeInstallPromptEvent | null = null;
let installedNow = false;
let version = 0;
const listeners = new Set<() => void>();
const emit = () => {
  version++;
  listeners.forEach((l) => l());
};

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e as BeforeInstallPromptEvent;
    emit();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    installedNow = true;
    try {
      localStorage.setItem(INSTALLED_KEY, String(Date.now()));
    } catch {
      /* private mode */
    }
    emit();
  });
  window.matchMedia?.('(display-mode: standalone)').addEventListener?.('change', emit);
}

export function isStandalone() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.matchMedia?.('(display-mode: minimal-ui)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true ||
    document.referrer.startsWith('android-app://')
  );
}

export type InstallPlatform =
  | 'ios'
  | 'android-chrome'
  | 'android-samsung'
  | 'android-firefox'
  | 'android-other'
  | 'desktop-chromium'
  | 'desktop-safari'
  | 'desktop-firefox'
  | 'desktop-other'
  | 'in-app';

export function detectPlatform(ua = typeof navigator === 'undefined' ? '' : navigator.userAgent): InstallPlatform {
  const touchMac =
    typeof navigator !== 'undefined' && /Macintosh/.test(ua) && (navigator.maxTouchPoints ?? 0) > 1;
  if (/FBAN|FBAV|Instagram|Line\/|TikTok|musical_ly|BytedanceWebview|WhatsApp|Snapchat|Twitter|; wv\)/i.test(ua))
    return 'in-app';
  if (/iPhone|iPad|iPod/i.test(ua) || touchMac) return 'ios';
  if (/Android/i.test(ua)) {
    if (/SamsungBrowser/i.test(ua)) return 'android-samsung';
    if (/Firefox/i.test(ua)) return 'android-firefox';
    if (/Chrome|EdgA|OPR/i.test(ua)) return 'android-chrome';
    return 'android-other';
  }
  if (/Firefox/i.test(ua)) return 'desktop-firefox';
  if (/Edg\/|Chrome|Chromium|OPR/i.test(ua)) return 'desktop-chromium';
  if (/Safari/i.test(ua)) return 'desktop-safari';
  return 'desktop-other';
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => void listeners.delete(l);
}

/** Whether the browser offered installation, plus a function to trigger it. */
export function useInstallPrompt() {
  useSyncExternalStore(subscribe, () => version, () => 0);
  const standalone = isStandalone();
  const install = async () => {
    if (!deferred) return false;
    const ev = deferred;
    await ev.prompt();
    const { outcome } = await ev.userChoice;
    deferred = null;
    emit();
    return outcome === 'accepted';
  };
  return {
    /** The native one-tap prompt is ready. */
    available: !!deferred,
    /** Running as the installed app right now. */
    standalone,
    /** Installed (now or earlier) — the user can open it from the home screen. */
    installed: standalone || installedNow,
    platform: detectPlatform(),
    install,
  };
}
