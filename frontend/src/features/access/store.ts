/**
 * Mode Disabilitas — client state.
 *
 * Privacy by design (proposal §4.3, §5.4):
 *  - Voluntary: nothing here is required to use SiagaAI.
 *  - No medical diagnosis is asked for — only how the user prefers to receive alerts.
 *  - Stored on THIS device only (localStorage, `siaga.access`); never synced to the server
 *    and never sent to the AI gateway (only coarse need categories are, see `accessAiContext`).
 *  - Deletable at any time ("Hapus data Mode Disabilitas" or Settings → delete all local data).
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { t } from '@/lib/i18n';

export type AccessNeed = 'deaf' | 'blind' | 'physical' | 'intellectual';
export type MobilityAid = 'wheelchair' | 'crutches' | 'walker' | 'cane' | 'prosthetic' | 'oxygen';

export interface Companion {
  name: string;
  /** How the user addresses them, e.g. "Ibu", "Kak Rina" — used in simple sentences. */
  relation: string;
  phone: string;
  /** Small compressed JPEG data URL (≈10–20 KB). Optional. */
  photo?: string;
  /** The companion has agreed to be contacted. */
  agreed: boolean;
}

export interface AccessPrefs {
  /** Repeating vibration on alerts (device-dependent; never the only cue). */
  vibration: boolean;
  /** Read alerts & steps aloud with the device's speech engine. */
  voice: boolean;
  /** Speech rate, 0.7–1.3. */
  voiceRate: number;
  /** Slow pulsing red screen on alerts (≤1 flash/s, photosensitivity-safe). */
  flash: boolean;
  /** Short sentences, one step per screen. */
  simple: boolean;
  /** "Bersiap" early alerts from Moderate (41+) instead of High (61+). */
  earlyWarning: boolean;
  /** Stronger text & border contrast app-wide. */
  highContrast: boolean;
  /** Stop non-essential animation app-wide. */
  reduceMotion: boolean;
}

interface AccessState {
  needs: AccessNeed[];
  aids: MobilityAid[];
  companion: Companion | null;
  prefs: AccessPrefs;
  /** ISO time the user consented to store these preferences on the device. */
  consentAt: string | null;
  /** Alert keys already acknowledged → ISO time (so an alert does not re-open on every visit). */
  acknowledged: Record<string, string>;
  /** Last time the user reported "Saya sudah aman". */
  lastSafeAt: string | null;
  /** Last completed alert drill. */
  lastDrillAt: string | null;

  toggleNeed: (n: AccessNeed) => void;
  setNeeds: (n: AccessNeed[]) => void;
  toggleAid: (a: MobilityAid) => void;
  setCompanion: (c: Companion | null) => void;
  setPref: <K extends keyof AccessPrefs>(k: K, v: AccessPrefs[K]) => void;
  setConsent: (v: boolean) => void;
  acknowledge: (key: string) => void;
  markSafe: () => void;
  markDrill: () => void;
  reset: () => void;
}

export const DEFAULT_PREFS: AccessPrefs = {
  vibration: false,
  voice: false,
  voiceRate: 0.95,
  flash: false,
  simple: false,
  earlyWarning: false,
  highContrast: false,
  reduceMotion: false,
};

/** Human labels for preferences (used to tell the user exactly what was switched on). */
export const PREF_LABELS = (): Record<Exclude<keyof AccessPrefs, 'voiceRate'>, string> => ({
  vibration: t('Getar berulang', 'Repeating vibration'),
  voice: t('Peringatan dibacakan suara', 'Alerts read aloud'),
  flash: t('Layar merah berkedip', 'Red screen pulse'),
  simple: t('Bahasa sederhana', 'Simple language'),
  earlyWarning: t('Peringatan lebih awal', 'Earlier alerts'),
  highContrast: t('Kontras tinggi', 'High contrast'),
  reduceMotion: t('Kurangi animasi', 'Reduce motion'),
});

/** Sensible defaults switched on when a need is first selected (all can be changed after). */
export const PRESETS: Record<AccessNeed, Partial<AccessPrefs>> = {
  deaf: { vibration: true, flash: true },
  blind: { voice: true, highContrast: true },
  physical: { earlyWarning: true },
  intellectual: { simple: true, voice: true },
};

const ACK_TTL_MS = 12 * 60 * 60 * 1000;

const initial = {
  needs: [] as AccessNeed[],
  aids: [] as MobilityAid[],
  companion: null,
  prefs: DEFAULT_PREFS,
  consentAt: null,
  acknowledged: {},
  lastSafeAt: null,
  lastDrillAt: null,
};

export const useAccessStore = create<AccessState>()(
  persist(
    (set, get) => ({
      ...initial,
      toggleNeed: (n) => {
        const has = get().needs.includes(n);
        const needs = has ? get().needs.filter((x) => x !== n) : [...get().needs, n];
        set({
          needs,
          prefs: has ? get().prefs : { ...get().prefs, ...PRESETS[n] },
          consentAt: get().consentAt ?? (needs.length ? new Date().toISOString() : null),
          aids: n === 'physical' && has ? [] : get().aids,
        });
      },
      setNeeds: (needs) => {
        let prefs = get().prefs;
        for (const n of needs) if (!get().needs.includes(n)) prefs = { ...prefs, ...PRESETS[n] };
        set({ needs, prefs, consentAt: get().consentAt ?? (needs.length ? new Date().toISOString() : null) });
      },
      toggleAid: (a) =>
        set({ aids: get().aids.includes(a) ? get().aids.filter((x) => x !== a) : [...get().aids, a] }),
      setCompanion: (companion) => set({ companion }),
      setPref: (k, v) => set({ prefs: { ...get().prefs, [k]: v } }),
      setConsent: (v) => set({ consentAt: v ? new Date().toISOString() : null }),
      acknowledge: (key) => {
        const now = Date.now();
        const next: Record<string, string> = {};
        for (const [k, at] of Object.entries(get().acknowledged)) {
          if (now - Date.parse(at) < ACK_TTL_MS) next[k] = at;
        }
        next[key] = new Date(now).toISOString();
        set({ acknowledged: next });
      },
      markSafe: () => set({ lastSafeAt: new Date().toISOString() }),
      markDrill: () => set({ lastDrillAt: new Date().toISOString() }),
      reset: () => set({ ...initial }),
    }),
    {
      name: 'siaga.access',
      storage: createJSONStorage(() => localStorage),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<AccessState>;
        return { ...current, ...p, prefs: { ...DEFAULT_PREFS, ...(p.prefs ?? {}) } };
      },
    },
  ),
);

export const isAcknowledged = (acks: Record<string, string>, key: string) => {
  const at = acks[key];
  return !!at && Date.now() - Date.parse(at) < ACK_TTL_MS;
};

/** Derived, need-aware switches the UI reads (preferences can only add, never remove, a need's core cue). */
export interface AccessFlags {
  active: boolean;
  deaf: boolean;
  blind: boolean;
  physical: boolean;
  intellectual: boolean;
  voice: boolean;
  vibrate: boolean;
  flash: boolean;
  simple: boolean;
  early: boolean;
}

export function accessFlags(s: Pick<AccessState, 'needs' | 'prefs'>): AccessFlags {
  const has = (n: AccessNeed) => s.needs.includes(n);
  return {
    active: s.needs.length > 0,
    deaf: has('deaf'),
    blind: has('blind'),
    physical: has('physical'),
    intellectual: has('intellectual'),
    voice: s.prefs.voice,
    vibrate: s.prefs.vibration,
    flash: s.prefs.flash && !s.prefs.reduceMotion,
    simple: s.prefs.simple,
    early: s.prefs.earlyWarning,
  };
}

export const useAccessFlags = () => {
  const needs = useAccessStore((s) => s.needs);
  const prefs = useAccessStore((s) => s.prefs);
  return accessFlags({ needs, prefs });
};
