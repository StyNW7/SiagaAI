import { create } from 'zustand';
import type { EmergencyHazard } from './emergency-content';

export interface EmergencyAlert {
  /** Dedupe key (alert id + level) so an acknowledged alert is not shown again for 12 h. */
  key: string;
  hazard: EmergencyHazard;
  /** `danger` = act now · `prepare` = early "get ready" alert (physical-disability profile). */
  severity: 'danger' | 'prepare';
  title: string;
  location: string;
  source: string;
  official: boolean;
  drill?: boolean;
  /** Other alerts that qualified at the same time — acknowledged together so they do not queue up. */
  alsoKeys?: string[];
}

interface EmergencyState {
  alert: EmergencyAlert | null;
  show: (a: EmergencyAlert) => void;
  close: () => void;
}

/** Which accessible alert (if any) is on screen. Not persisted. */
export const useEmergencyStore = create<EmergencyState>()((set) => ({
  alert: null,
  show: (alert) => set({ alert }),
  close: () => set({ alert: null }),
}));
