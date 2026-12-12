import { useEffect, useRef } from 'react';
import { useAlerts } from '@/features/alerts/use-alerts';
import { HAZARDS, RISK_LEVELS } from '@/lib/risk-levels';
import { t } from '@/lib/i18n';
import type { SiagaAlert } from '@/types/domain';
import { ALARM_PATTERN } from './device';
import { EMERGENCY } from './emergency-content';
import { useEmergencyStore, type EmergencyAlert } from './emergency-store';
import { isAcknowledged, useAccessStore } from './store';

const QUAKE_WINDOW_MS = 30 * 60_000;

/**
 * Turns the Alert Center feed into an accessible, full-screen alert for users who enabled
 * Mode Disabilitas. Only alerts about the user's own area qualify:
 *  - official BMKG weather warnings for the user's province,
 *  - recent (≤30 min) quakes rated warning/critical for this location,
 *  - SiagaAI indicative scores High/Critical — or Moderate as an early "Bersiap" alert
 *    when early warning is on (physical-disability profile).
 * Each hazard/severity opens once per place; after "Tutup" it stays quiet for 12 hours.
 */
export function AccessAlertWatcher() {
  const needs = useAccessStore((s) => s.needs);
  const early = useAccessStore((s) => s.prefs.earlyWarning);
  const acks = useAccessStore((s) => s.acknowledged);
  const open = useEmergencyStore((s) => s.alert);
  const show = useEmergencyStore((s) => s.show);
  const { alerts, view } = useAlerts();
  const shown = useRef(new Set<string>());
  const active = needs.length > 0;

  useEffect(() => {
    if (!active || open) return;
    // The default city is a placeholder, not where the user is.
    if (view.location.source === 'default' || view.scenario) return;
    const pending: EmergencyAlert[] = [];
    for (const a of alerts) {
      const e = toEmergency(a, early, view.location.name);
      if (!e || shown.current.has(e.key) || isAcknowledged(acks, e.key)) continue;
      if (!pending.some((p) => p.key === e.key)) pending.push(e);
    }
    if (!pending.length) return;
    // Most severe first: official/danger beats an early "Bersiap" alert.
    pending.sort((x, y) => Number(x.severity === 'prepare') - Number(y.severity === 'prepare'));
    const [first, ...rest] = pending;
    const e: EmergencyAlert = { ...first, alsoKeys: rest.map((r) => r.key) };
    // Let the page settle first so the alert does not fight with route transitions.
    const id = setTimeout(() => {
      for (const p of pending) shown.current.add(p.key);
      show(e);
      // The full-screen alert waits inside the app; if the user is not looking at it,
      // also raise a system notification (with vibration) so it is noticed right away.
      if (document.visibilityState === 'hidden') notifyInBackground(e);
    }, 900);
    return () => clearTimeout(id);
  }, [active, open, alerts, early, acks, view.location.source, view.location.name, view.scenario, show]);

  return null;
}

function notifyInBackground(e: EmergencyAlert) {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
  const title = `${e.severity === 'prepare' ? t('BERSIAP', 'GET READY') : t('BAHAYA', 'DANGER')} · ${e.title}`;
  const opts: NotificationOptions & { vibrate?: number[] } = {
    body: `${e.location} — ${t('Buka SiagaAI untuk langkah keselamatan.', 'Open SiagaAI for safety steps.')}`,
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    tag: `access-${e.key}`,
    requireInteraction: true,
    vibrate: ALARM_PATTERN,
  };
  navigator.serviceWorker
    ?.getRegistration()
    .then((reg) => {
      if (reg) return reg.showNotification(title, opts);
      new Notification(title, opts);
    })
    .catch(() => undefined);
}

function toEmergency(a: SiagaAlert, early: boolean, place: string): EmergencyAlert | null {
  if (!a.hazard || !a.local) return null;
  if (a.hazard === 'quake') {
    const key = `${a.id}|${a.level}`;
    if (a.level !== 'critical' && a.level !== 'warning') return null;
    if (Date.now() - Date.parse(a.time) > QUAKE_WINDOW_MS) return null;
    return {
      key,
      hazard: 'quake',
      severity: 'danger',
      title: a.title,
      location: place,
      source: t('BMKG · Resmi', 'BMKG · Official'),
      official: true,
    };
  }
  // One acknowledgement covers every alert of the same hazard & severity for this place
  // (BMKG often issues several overlapping warnings for one province); escalation re-alerts.
  if (a.origin === 'official') {
    return {
      key: `${a.hazard}|danger|${place}`,
      hazard: a.hazard,
      severity: 'danger',
      title: t(`Peringatan ${a.category.toLowerCase()} di wilayah Anda`, `${a.category} warning in your area`),
      location: place,
      source: t('BMKG · Resmi', 'BMKG · Official'),
      official: true,
    };
  }
  if (a.origin !== 'siaga') return null;
  const danger = a.level === 'critical' || a.level === 'warning';
  if (!danger && !(early && a.level === 'advisory')) return null;
  const noun = EMERGENCY[a.hazard].noun;
  const lvl = a.level === 'critical' ? RISK_LEVELS.critical.label : RISK_LEVELS.high.label;
  return {
    key: `${a.hazard}|${danger ? 'danger' : 'prepare'}|${place}`,
    hazard: a.hazard,
    severity: danger ? 'danger' : 'prepare',
    title: danger
      ? t(`Risiko ${noun} ${lvl.toLowerCase()} di sekitar Anda`, `${lvl} ${HAZARDS[a.hazard].label.toLowerCase()} risk near you`)
      : t(`Potensi ${noun} meningkat di sekitar Anda`, `${HAZARDS[a.hazard].label} risk is rising near you`),
    location: place,
    source: t('SiagaAI · Indikatif', 'SiagaAI · Indicative'),
    official: false,
  };
}

/** Applies app-wide accessibility classes to <html> (works on every page, including the landing). */
export function useAccessSync() {
  const contrast = useAccessStore((s) => s.prefs.highContrast);
  const motion = useAccessStore((s) => s.prefs.reduceMotion);
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('a11y-contrast', contrast);
    root.classList.toggle('a11y-reduce-motion', motion);
  }, [contrast, motion]);
}
