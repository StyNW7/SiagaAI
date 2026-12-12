/**
 * Lingkar Keluarga (family circle) — live, opt-in location & safety status shared between the
 * devices of one family. Members join with a private invite code; nothing is stored on a server:
 * live state travels over Supabase Realtime (presence + broadcast) and each device keeps only the
 * last state it saw of the others (coarsened to ~100 m) so "last seen" survives a reload.
 */
import { z } from 'zod';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { HazardType, RiskLevel } from '@/features/risk/engine/types';
import type { AgeGroup } from '@/types/domain';
import { uid } from '@/lib/utils';
import { t } from '@/lib/i18n';

export type CheckStatus = 'safe' | 'evacuating' | 'help' | 'unknown';

export interface MemberPosition {
  lat: number;
  lon: number;
  accuracyM?: number;
  precise: boolean;
  place?: string;
  region?: string;
  at: string;
}

export interface MemberState {
  id: string;
  name: string;
  relation: string;
  ageGroup: AgeGroup;
  status: CheckStatus;
  statusAt: string;
  pos?: MemberPosition;
  risk?: { level: RiskLevel; score: number; primaryHazard: HazardType; place: string };
  battery?: { level: number; charging: boolean };
  updatedAt: string;
}

export interface CircleInfo {
  code: string;
  name: string;
  joinedAt: string;
  createdByMe: boolean;
}

/* ── Invite codes ─────────────────────────────────────────────────────── */

/** No 0/O/1/I/L — easy to read aloud or over the phone. 10 chars ≈ 50 bits. */
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 10;

export function generateCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(CODE_LENGTH));
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('');
}

/** Accepts "abcde-fghjk", links, spaces… and returns the bare code, or null if invalid. */
export function normalizeCode(input: string): string | null {
  const fromLink = /[?&]join=([^&#\s]+)/i.exec(input)?.[1] ?? input;
  const code = decodeURIComponent(fromLink)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  if (code.length !== CODE_LENGTH) return null;
  return [...code].every((c) => ALPHABET.includes(c)) ? code : null;
}

export const formatCode = (code: string) => `${code.slice(0, 5)}-${code.slice(5)}`;

export const inviteLink = (code: string) =>
  `${window.location.origin}/app/family?join=${code}`;

/* ── Incoming payload validation (never trust another device) ─────────── */

const iso = z.string().max(40);
const memberSchema = z.object({
  id: z.string().min(4).max(64),
  name: z.string().trim().min(1).max(40),
  relation: z.string().max(30),
  ageGroup: z.enum(['infant', 'child', 'teen', 'adult', 'elderly']),
  status: z.enum(['safe', 'evacuating', 'help', 'unknown']),
  statusAt: iso,
  pos: z
    .object({
      lat: z.number().min(-90).max(90),
      lon: z.number().min(-180).max(180),
      accuracyM: z.number().min(0).max(1e6).optional(),
      precise: z.boolean(),
      place: z.string().max(80).optional(),
      region: z.string().max(80).optional(),
      at: iso,
    })
    .optional(),
  risk: z
    .object({
      level: z.enum(['safe', 'low', 'moderate', 'high', 'critical']),
      score: z.number().min(0).max(100),
      primaryHazard: z.enum(['flood', 'fire', 'smoke', 'weather']),
      place: z.string().max(80),
    })
    .optional(),
  battery: z.object({ level: z.number().min(0).max(1), charging: z.boolean() }).optional(),
  updatedAt: iso,
});

export function parseMember(raw: unknown): MemberState | null {
  const r = memberSchema.safeParse(raw);
  return r.success ? (r.data as MemberState) : null;
}

/* ── Labels ───────────────────────────────────────────────────────────── */

export const STATUS_META = (): Record<
  CheckStatus,
  { label: string; short: string; tone: 'success' | 'warning' | 'danger' | 'neutral'; color: string }
> => ({
  safe: { label: t('Saya aman', 'I am safe'), short: t('Aman', 'Safe'), tone: 'success', color: '#208A61' },
  evacuating: {
    label: t('Sedang mengungsi', 'Evacuating'),
    short: t('Mengungsi', 'Evacuating'),
    tone: 'warning',
    color: '#D99A22',
  },
  help: { label: t('Butuh bantuan', 'Need help'), short: t('Butuh bantuan', 'Need help'), tone: 'danger', color: '#C62A1F' },
  unknown: { label: t('Belum ada kabar', 'No update yet'), short: t('Belum kabar', 'No update'), tone: 'neutral', color: '#8A8984' },
});

/* ── Store ────────────────────────────────────────────────────────────── */

export type Connection = 'idle' | 'connecting' | 'live' | 'local' | 'error';

interface CircleStore {
  deviceId: string;
  circle: CircleInfo | null;
  me: { name: string; relation: string; ageGroup: AgeGroup };
  sharing: boolean;
  precise: boolean;
  status: CheckStatus;
  statusAt: string;
  /** Last known state of the other members (persisted, coarsened). */
  members: Record<string, MemberState>;
  /** In-memory only. */
  online: string[];
  connection: Connection;
  myPos: MemberPosition | null;
  focus: { id: string; key: number } | null;

  create: (name: string, me: CircleStore['me']) => string;
  join: (code: string, me: CircleStore['me']) => void;
  leave: () => void;
  setMe: (me: Partial<CircleStore['me']>) => void;
  setSharing: (v: boolean) => void;
  setPrecise: (v: boolean) => void;
  setStatus: (s: CheckStatus) => void;
  upsertMembers: (list: MemberState[]) => void;
  forget: (id: string) => void;
  setOnline: (ids: string[]) => void;
  setConnection: (c: Connection) => void;
  setMyPos: (p: MemberPosition | null) => void;
  focusMember: (id: string) => void;
}

const now = () => new Date().toISOString();
const coarse = (n: number) => Math.round(n * 1000) / 1000;

export const useCircleStore = create<CircleStore>()(
  persist(
    (set, get) => ({
      deviceId: uid(),
      circle: null,
      me: { name: '', relation: 'Lainnya', ageGroup: 'adult' },
      sharing: false,
      precise: true,
      status: 'unknown',
      statusAt: now(),
      members: {},
      online: [],
      connection: 'idle',
      myPos: null,
      focus: null,

      create: (name, me) => {
        const code = generateCode();
        set({
          circle: { code, name: name.trim() || t('Keluarga Kita', 'Our Family'), joinedAt: now(), createdByMe: true },
          me,
          members: {},
          status: 'safe',
          statusAt: now(),
        });
        return code;
      },
      join: (code, me) =>
        set({
          circle: { code, name: t('Lingkar Keluarga', 'Family Circle'), joinedAt: now(), createdByMe: false },
          me,
          members: {},
          status: 'safe',
          statusAt: now(),
        }),
      leave: () =>
        set({ circle: null, members: {}, online: [], sharing: false, myPos: null, connection: 'idle', status: 'unknown' }),
      setMe: (me) => set({ me: { ...get().me, ...me } }),
      setSharing: (sharing) => set(sharing ? { sharing } : { sharing, myPos: null }),
      setPrecise: (precise) => set({ precise }),
      setStatus: (status) => set({ status, statusAt: now() }),
      upsertMembers: (list) => {
        const self = get().deviceId;
        const next = { ...get().members };
        let changed = false;
        for (const m of list) {
          if (m.id === self) continue;
          const prev = next[m.id];
          if (prev && prev.updatedAt > m.updatedAt) continue;
          // Keep the last known position when a member stops sharing — but mark it as old.
          next[m.id] = { ...m, pos: m.pos ?? prev?.pos };
          changed = true;
        }
        if (changed) set({ members: next });
      },
      forget: (id) => {
        const next = { ...get().members };
        delete next[id];
        set({ members: next });
      },
      setOnline: (online) => set({ online }),
      setConnection: (connection) => set({ connection }),
      setMyPos: (myPos) => set({ myPos }),
      focusMember: (id) => set({ focus: { id, key: Date.now() } }),
    }),
    {
      name: 'siaga.circle',
      storage: createJSONStorage(() => localStorage),
      version: 1,
      partialize: (s) => ({
        deviceId: s.deviceId,
        circle: s.circle,
        me: s.me,
        sharing: s.sharing,
        precise: s.precise,
        status: s.status,
        statusAt: s.statusAt,
        // Others' positions are kept only coarsely (~100 m) on this device.
        members: Object.fromEntries(
          Object.entries(s.members).map(([k, m]) => [
            k,
            m.pos ? { ...m, pos: { ...m.pos, lat: coarse(m.pos.lat), lon: coarse(m.pos.lon) } } : m,
          ]),
        ),
      }),
    },
  ),
);

/** How long after the last heartbeat a member still counts as "live". */
export const STALE_MS = 2 * 60_000;
