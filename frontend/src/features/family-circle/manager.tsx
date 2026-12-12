import { useEffect, useMemo, useRef, useState } from 'react';
import { Siren } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { useRiskAssessment } from '@/hooks/use-siaga-data';
import { haversineKm } from '@/lib/geo';
import { reverseGeocode } from '@/services/geo/geocoding';
import { useAuthStore, useLocationStore, useProfileStore } from '@/stores';
import { t } from '@/lib/i18n';
import { useCircleStore, type MemberPosition, type MemberState } from './model';
import { connectCircle, type CircleConnection, type CircleEvent } from './transport';

let current: CircleConnection | null = null;
let lastState: MemberState | null = null;

/** Imperative actions for the UI (no-ops while disconnected). */
export const circleActions = {
  sos() {
    if (current && lastState) current.send({ type: 'sos', from: { ...lastState, status: 'help' } });
  },
  requestCheckIn() {
    if (current && lastState) current.send({ type: 'ping', from: lastState });
  },
};

/** App-wide banner while any family member has an active SOS (hidden on the Family page itself). */
export function FamilySosBanner() {
  const members = useCircleStore((s) => s.members);
  const { pathname } = useLocation();
  const help = Object.values(members).filter((m) => m.status === 'help');
  if (!help.length || pathname.startsWith('/app/family')) return null;
  const first = help[0];
  return (
    <Link
      to="/app/family"
      role="alert"
      className="flex items-center gap-3 bg-risk-critical px-4 py-2.5 text-white transition-[filter] hover:brightness-95 sm:px-6 lg:px-10"
    >
      <Siren className="size-5 shrink-0 animate-pulse" aria-hidden />
      <span className="min-w-0 flex-1 truncate text-[13.5px] font-semibold">
        {help.map((m) => m.name).join(', ')} {t('butuh bantuan', 'needs help')}
        {first.pos?.place ? ` — ${first.pos.place}` : ''}
      </span>
      <span className="shrink-0 rounded-full bg-white/20 px-3 py-1 text-[12px] font-bold">{t('Lihat lokasi', 'See location')}</span>
    </Link>
  );
}

/** Mounted once in the app shell: keeps the family circle connected on every page. */
export function FamilyCircleManager() {
  const code = useCircleStore((s) => s.circle?.code);
  return code ? <CircleSession key={code} code={code} /> : null;
}

function CircleSession({ code }: { code: string }) {
  const navigate = useNavigate();
  const deviceId = useCircleStore((s) => s.deviceId);
  const me = useCircleStore((s) => s.me);
  const status = useCircleStore((s) => s.status);
  const statusAt = useCircleStore((s) => s.statusAt);
  const sharing = useCircleStore((s) => s.sharing);
  const precise = useCircleStore((s) => s.precise);
  const myPos = useCircleStore((s) => s.myPos);
  const { assessment, location } = useRiskAssessment();
  const battery = useBattery();
  const conn = useRef<CircleConnection | null>(null);
  const alerted = useRef(alertedSet());
  const nav = useRef(navigate);
  nav.current = navigate;

  /* ── connection ─────────────────────────────────────────────────────── */
  useEffect(() => {
    const store = useCircleStore.getState;
    const onEvent = (e: CircleEvent) => {
      if (e.type === 'leave') return store().forget(e.id);
      store().upsertMembers([e.from]);
      if (e.type === 'sos') raiseSos(e.from, alerted.current, nav.current);
      if (e.type === 'ping')
        toast(t(`${e.from.name} menanyakan kabarmu`, `${e.from.name} is asking how you are`), {
          description: t('Kirim status agar keluarga tenang.', 'Send your status so your family can relax.'),
          duration: 20_000,
          action: {
            label: t('Saya aman', "I'm safe"),
            onClick: () => store().setStatus('safe'),
          },
          cancel: { label: t('Buka', 'Open'), onClick: () => nav.current('/app/family') },
        });
    };
    const c = connectCircle(code, deviceId, {
      onMembers: (members, online) => {
        store().upsertMembers(members);
        store().setOnline(online.filter((id) => id !== deviceId));
        for (const m of members) if (m.status === 'help' && m.id !== deviceId) raiseSos(m, alerted.current, nav.current);
      },
      onEvent,
      onStatus: (s) => store().setConnection(s),
    });
    conn.current = c;
    current = c;
    return () => {
      c.close();
      if (current === c) current = null;
      conn.current = null;
      store().setOnline([]);
      store().setConnection('idle');
    };
  }, [code, deviceId]);

  /* ── location sharing ───────────────────────────────────────────────── */
  useEffect(() => {
    if (!sharing) return;
    if (!('geolocation' in navigator)) {
      useCircleStore.getState().setSharing(false);
      toast.error(t('Perangkat ini tidak mendukung GPS.', 'This device does not support GPS.'));
      return;
    }
    let lastFix: { lat: number; lon: number; at: number } | null = null;
    let geocoded: { lat: number; lon: number; place?: string; region?: string } | null = null;
    let cancelled = false;
    const id = navigator.geolocation.watchPosition(
      async (p) => {
        const point = { lat: p.coords.latitude, lon: p.coords.longitude };
        const moved = lastFix ? haversineKm(lastFix, point) * 1000 : Infinity;
        // Throttle: a meaningful move (≥ 25 m) or a fresh heartbeat every minute.
        if (lastFix && moved < 25 && Date.now() - lastFix.at < 60_000) return;
        lastFix = { ...point, at: Date.now() };
        if (!geocoded || haversineKm(geocoded, point) > 0.8) {
          geocoded = { ...point };
          const place = await reverseGeocode(point).catch(() => null);
          if (cancelled) return;
          geocoded = { ...point, place: place?.name, region: place?.region };
          // First fix while still on the default city: use it as the active location too,
          // so the risk shared with the family matches where this member really is.
          const loc = useLocationStore.getState();
          if (!loc.current && place)
            loc.setCurrent({
              id: `gps-${Date.now()}`,
              name: place.name,
              region: place.region,
              provinceCode: place.provinceCode,
              ...point,
              source: 'gps',
              accuracyM: p.coords.accuracy,
            });
        }
        const pos: MemberPosition = {
          ...point,
          accuracyM: Math.round(p.coords.accuracy),
          precise: true,
          place: geocoded.place,
          region: geocoded.region,
          at: new Date(p.timestamp || Date.now()).toISOString(),
        };
        useCircleStore.getState().setMyPos(pos);
      },
      (err) => {
        if (err.code === 1) {
          useCircleStore.getState().setSharing(false);
          toast.error(t('Izin lokasi ditolak', 'Location permission denied'), {
            description: t(
              'Aktifkan izin lokasi untuk SiagaAI di pengaturan browser agar keluarga bisa melihat posisimu.',
              'Allow location for SiagaAI in your browser settings so your family can see where you are.',
            ),
          });
        }
      },
      { enableHighAccuracy: true, maximumAge: 30_000, timeout: 30_000 },
    );
    return () => {
      cancelled = true;
      navigator.geolocation.clearWatch(id);
    };
  }, [sharing]);

  /* ── publish my state ───────────────────────────────────────────────── */
  const auth = useAuthStore((s) => s.user);
  const profileName = useProfileStore((s) => s.profile.displayName);
  const state = useMemo<MemberState>(() => {
    const shared = sharing && myPos ? approximate(myPos, precise) : undefined;
    return {
      id: deviceId,
      name: (me.name || profileName || auth?.name || t('Anggota', 'Member')).slice(0, 40),
      relation: me.relation,
      ageGroup: me.ageGroup,
      status,
      statusAt,
      pos: shared,
      risk: assessment
        ? {
            level: assessment.personal.level,
            score: assessment.personal.score,
            primaryHazard: assessment.personal.primaryHazard,
            place: location.name.slice(0, 80),
          }
        : undefined,
      battery: battery ?? undefined,
      updatedAt: new Date().toISOString(),
    };
  }, [deviceId, me, profileName, auth?.name, status, statusAt, sharing, myPos, precise, assessment, location.name, battery]);

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSent = useRef(0);
  useEffect(() => {
    lastState = state;
    const send = () => {
      lastSent.current = Date.now();
      conn.current?.track(state);
    };
    if (timer.current) clearTimeout(timer.current);
    const wait = Math.max(0, 3000 - (Date.now() - lastSent.current));
    timer.current = setTimeout(send, wait);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [state]);

  // Heartbeat so "last seen" stays fresh while the app is open.
  useEffect(() => {
    const id = setInterval(() => {
      if (lastState) conn.current?.track({ ...lastState, updatedAt: new Date().toISOString() });
    }, 60_000);
    return () => clearInterval(id);
  }, []);

  return null;
}

/** Approximate sharing rounds to ~1 km and drops the exact place accuracy. */
function approximate(p: MemberPosition, precise: boolean): MemberPosition {
  if (precise) return { ...p, lat: Math.round(p.lat * 1e5) / 1e5, lon: Math.round(p.lon * 1e5) / 1e5 };
  return { ...p, lat: Math.round(p.lat * 100) / 100, lon: Math.round(p.lon * 100) / 100, accuracyM: 1000, precise: false };
}

const ALERTED_KEY = 'siaga.circle.alerted';
function alertedSet() {
  try {
    return new Set<string>(JSON.parse(sessionStorage.getItem(ALERTED_KEY) ?? '[]'));
  } catch {
    return new Set<string>();
  }
}

function raiseSos(m: MemberState, alerted: Set<string>, navigate: (to: string) => void) {
  const key = `${m.id}:${m.statusAt}`;
  if (alerted.has(key)) return;
  alerted.add(key);
  try {
    sessionStorage.setItem(ALERTED_KEY, JSON.stringify([...alerted].slice(-50)));
  } catch {
    /* ignore */
  }
  const where = m.pos?.place ? ` — ${m.pos.place}` : '';
  toast.error(t(`${m.name} butuh bantuan!`, `${m.name} needs help!`), {
    description: t(`Status darurat dikirim${where}. Hubungi segera.`, `Emergency status sent${where}. Get in touch now.`),
    duration: Infinity,
    action: { label: t('Lihat lokasi', 'See location'), onClick: () => navigate('/app/family') },
  });
  navigator.vibrate?.([300, 120, 300, 120, 600]);
  if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    const opts = {
      body: t(`${m.name} mengirim status darurat${where}.`, `${m.name} sent an emergency status${where}.`),
      icon: '/icons/icon-192.png',
      tag: `sos-${m.id}`,
      requireInteraction: true,
    };
    navigator.serviceWorker
      ?.getRegistration()
      .then((reg) => {
        if (reg) return reg.showNotification('SiagaAI · SOS', opts);
        new Notification('SiagaAI · SOS', opts);
      })
      .catch(() => undefined);
  }
}

interface BatteryManagerLike extends EventTarget {
  level: number;
  charging: boolean;
}

/** Battery level where the Battery Status API exists (Chromium); otherwise null. */
function useBattery() {
  const [state, setState] = useState<{ level: number; charging: boolean } | null>(null);
  useEffect(() => {
    const nav = navigator as Navigator & { getBattery?: () => Promise<BatteryManagerLike> };
    if (!nav.getBattery) return;
    let b: BatteryManagerLike | null = null;
    const update = () => {
      if (!b) return;
      const next = { level: Math.round(b.level * 100) / 100, charging: b.charging };
      setState((prev) => (prev?.level === next.level && prev.charging === next.charging ? prev : next));
    };
    nav
      .getBattery()
      .then((bm) => {
        b = bm;
        update();
        bm.addEventListener('levelchange', update);
        bm.addEventListener('chargingchange', update);
      })
      .catch(() => undefined);
    return () => {
      b?.removeEventListener('levelchange', update);
      b?.removeEventListener('chargingchange', update);
    };
  }, []);
  return state;
}
