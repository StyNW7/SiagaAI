/**
 * Accessible emergency content: one short command + 4–5 pictured steps per hazard.
 *
 * Grounded in public BNPB/BPBD, BMKG and Kemenkes guidance. Deliberately generic: SiagaAI
 * never invents evacuation points or "safe" routes (proposal §4.5) — steps always end by
 * deferring to officers and the companion.
 */
import {
  AlertTriangle,
  ArrowUpFromLine,
  Backpack,
  Ban,
  CloudLightning,
  DoorClosed,
  DoorOpen,
  Flame,
  GlassWater,
  Hourglass,
  House,
  Megaphone,
  Phone,
  ShieldCheck,
  Table,
  TreePine,
  Unplug,
  Waves,
  Wind,
  Activity,
  ZapOff,
  type LucideIcon,
} from 'lucide-react';
import type { AraPose } from '@/components/common/ara';
import type { HazardType } from '@/features/risk/engine/types';
import { t } from '@/lib/i18n';
import { aidLabel } from './meta';
import type { AccessNeed, MobilityAid } from './store';

export type EmergencyHazard = HazardType | 'quake';

export interface EmergencyStep {
  icon: LucideIcon;
  /** Regular wording. */
  text: string;
  /** ≤ 5 words, for the simple (one-step-per-screen) mode. */
  simple: string;
  /** Wording adapted for wheelchair / mobility-aid users, when it differs. */
  physical?: string;
}

export interface HazardEmergency {
  icon: LucideIcon;
  pose: AraPose;
  /** Background colour of the pictogram tile. */
  tint: string;
  /** "banjir", "flood" — used inside sentences. */
  noun: string;
  /** "Ada banjir." */
  simpleSentence: string;
  /** One-line command shown under DANGER. */
  command: string;
  steps: EmergencyStep[];
}

const step = (icon: LucideIcon, text: [string, string], simple: [string, string], physical?: [string, string]) => ({
  icon,
  get text() {
    return t(...text);
  },
  get simple() {
    return t(...simple);
  },
  get physical() {
    return physical ? t(...physical) : undefined;
  },
});

const notifyStep = () =>
  step(
    Phone,
    ['Kabari pendamping & ikuti arahan petugas atau BPBD.', 'Tell your companion & follow officers or BPBD.'],
    ['Telepon pendamping.', 'Call your companion.'],
  );

export const EMERGENCY: Record<EmergencyHazard, HazardEmergency> = {
  flood: {
    icon: Waves,
    pose: 'flood',
    tint: '#397EB8',
    get noun() {
      return t('banjir', 'flood');
    },
    get simpleSentence() {
      return t('Ada banjir.', 'There is a flood.');
    },
    get command() {
      return t('Segera pindah ke tempat yang lebih tinggi.', 'Move to higher ground now.');
    },
    steps: [
      step(ZapOff, ['Matikan listrik dari meteran bila aman.', 'Switch off the power at the meter if safe.'], ['Matikan listrik.', 'Turn off the power.']),
      step(
        Backpack,
        ['Ambil tas siaga, obat, dan dokumen penting.', 'Take your go-bag, medicine and documents.'],
        ['Ambil tas dan obat.', 'Take your bag and medicine.'],
      ),
      step(
        ArrowUpFromLine,
        ['Pindah ke lantai atas atau tempat yang lebih tinggi.', 'Move upstairs or to higher ground.'],
        ['Naik ke tempat tinggi.', 'Go up high.'],
        [
          'Minta bantuan pindah ke tempat tinggi sekarang, jangan tunggu air naik.',
          'Ask for help to move to higher ground now; do not wait for the water to rise.',
        ],
      ),
      step(
        Ban,
        ['Jangan berjalan atau berkendara melewati arus air.', 'Do not walk or drive through moving water.'],
        ['Jauhi air yang mengalir.', 'Stay away from moving water.'],
      ),
      notifyStep(),
    ],
  },
  fire: {
    icon: Flame,
    pose: 'alert',
    tint: '#D95332',
    get noun() {
      return t('kebakaran hutan dan lahan', 'wildfire');
    },
    get simpleSentence() {
      return t('Ada api dan asap.', 'There is fire and smoke.');
    },
    get command() {
      return t('Jauhi asap dan api, bersiap mengungsi.', 'Stay away from smoke and fire, get ready to leave.');
    },
    steps: [
      step(DoorClosed, ['Tutup pintu & jendela agar asap tidak masuk.', 'Close doors & windows to keep smoke out.'], ['Tutup pintu dan jendela.', 'Close doors and windows.']),
      step(ShieldCheck, ['Pakai masker N95 bila ada.', 'Wear an N95 mask if you have one.'], ['Pakai masker.', 'Put on a mask.']),
      step(
        Backpack,
        ['Siapkan tas siaga & cara untuk mengungsi.', 'Get your go-bag & a way to leave ready.'],
        ['Siapkan tas.', 'Get your bag ready.'],
        [
          'Siapkan alat bantu & minta pendamping menjemput lebih awal.',
          'Get your mobility aid ready & ask your companion to come early.',
        ],
      ),
      step(
        Megaphone,
        ['Ikuti arahan petugas; telepon 113 bila api mendekat.', 'Follow officers; call 113 if the fire gets close.'],
        ['Dengarkan petugas.', 'Listen to officers.'],
      ),
      notifyStep(),
    ],
  },
  smoke: {
    icon: Wind,
    pose: 'smoke',
    tint: '#73717E',
    get noun() {
      return t('asap', 'smoke');
    },
    get simpleSentence() {
      return t('Ada asap tebal.', 'There is thick smoke.');
    },
    get command() {
      return t('Masuk ke dalam ruangan dan tutup jendela.', 'Go indoors and close the windows.');
    },
    steps: [
      step(House, ['Masuk dan tetap di dalam ruangan.', 'Go and stay indoors.'], ['Masuk ke rumah.', 'Go inside.']),
      step(DoorClosed, ['Tutup pintu & jendela.', 'Close doors & windows.'], ['Tutup jendela.', 'Close the windows.']),
      step(ShieldCheck, ['Pakai masker N95 bila harus keluar.', 'Wear an N95 mask if you must go out.'], ['Pakai masker.', 'Put on a mask.']),
      step(GlassWater, ['Minum air yang cukup.', 'Drink enough water.'], ['Minum air.', 'Drink water.']),
      step(
        Phone,
        ['Kabari pendamping bila sesak napas; hubungi 119 bila berat.', 'Tell your companion if breathing is hard; call 119 if severe.'],
        ['Sesak? Telepon pendamping.', 'Hard to breathe? Call.'],
      ),
    ],
  },
  weather: {
    icon: CloudLightning,
    pose: 'weather',
    tint: '#6F63B5',
    get noun() {
      return t('cuaca ekstrem', 'extreme weather');
    },
    get simpleSentence() {
      return t('Ada badai.', 'There is a storm.');
    },
    get command() {
      return t('Berlindung di dalam bangunan yang kokoh.', 'Shelter inside a solid building.');
    },
    steps: [
      step(House, ['Masuk ke bangunan yang kokoh.', 'Go into a solid building.'], ['Masuk ke rumah.', 'Go inside.']),
      step(
        TreePine,
        ['Jauhi pohon, baliho & tiang listrik.', 'Stay away from trees, billboards & power poles.'],
        ['Jauhi pohon.', 'Stay away from trees.'],
      ),
      step(Unplug, ['Cabut alat elektronik dari stopkontak.', 'Unplug electrical devices.'], ['Cabut kabel listrik.', 'Unplug the cables.']),
      step(Hourglass, ['Tunggu sampai hujan & petir reda.', 'Wait until the rain & lightning stop.'], ['Tunggu sampai reda.', 'Wait until it stops.']),
      notifyStep(),
    ],
  },
  quake: {
    icon: Activity,
    pose: 'warning',
    tint: '#A4461A',
    get noun() {
      return t('gempa bumi', 'earthquake');
    },
    get simpleSentence() {
      return t('Ada gempa.', 'There is an earthquake.');
    },
    get command() {
      return t('Lindungi kepala dan jauhi kaca.', 'Protect your head and stay away from glass.');
    },
    steps: [
      step(
        Table,
        ['Berlindung di bawah meja kokoh, lindungi kepala.', 'Take cover under a sturdy table, protect your head.'],
        ['Masuk ke bawah meja.', 'Get under a table.'],
        ['Kunci roda kursi, lindungi kepala & leher dengan lengan.', 'Lock your wheels, protect your head & neck with your arms.'],
      ),
      step(
        Ban,
        ['Jauhi kaca, lemari & benda yang bisa jatuh.', 'Stay away from glass, cupboards & things that can fall.'],
        ['Jauhi kaca.', 'Stay away from glass.'],
      ),
      step(
        DoorOpen,
        ['Setelah guncangan berhenti, keluar ke tempat terbuka.', 'When the shaking stops, go out to an open area.'],
        ['Lalu keluar pelan-pelan.', 'Then go out slowly.'],
        ['Setelah guncangan berhenti, minta bantuan keluar ke tempat terbuka.', 'When the shaking stops, ask for help to get to an open area.'],
      ),
      step(
        AlertTriangle,
        ['Waspada gempa susulan; jangan pakai lift.', 'Watch for aftershocks; do not use lifts.'],
        ['Jangan pakai lift.', 'Do not use the lift.'],
      ),
      notifyStep(),
    ],
  },
};

/** Steps for this user (physical wording when relevant). */
export function stepsFor(hazard: EmergencyHazard, physical: boolean) {
  return EMERGENCY[hazard].steps.map((s) => ({
    icon: s.icon,
    text: physical && s.physical ? s.physical : s.text,
    simple: s.simple,
  }));
}

/** "Bawa barang ini" — essentials + the user's own aids. */
export function bringList(needs: AccessNeed[], aids: MobilityAid[]): string[] {
  const list = [
    t('Obat-obatan rutin', 'Regular medicines'),
    t('Ponsel & power bank', 'Phone & power bank'),
    t('Air minum', 'Drinking water'),
    t('KTP, KK & kartu BPJS', 'ID, family card & BPJS card'),
  ];
  for (const a of aids) list.push(aidLabel(a));
  if (aids.includes('wheelchair')) list.push(t('Pengisi daya kursi roda (bila elektrik)', 'Wheelchair charger (if electric)'));
  if (needs.includes('deaf')) list.push(t('Alat bantu dengar & baterai cadangan (bila ada)', 'Hearing aids & spare batteries (if any)'));
  if (needs.includes('blind')) list.push(t('Tongkat putih & kacamata/alat bantu baca', 'White cane & glasses/reading aids'));
  if (needs.includes('intellectual'))
    list.push(t('Kartu berisi nama & nomor pendamping', 'A card with your companion’s name & number'));
  list.push(t('Peluit & senter', 'Whistle & flashlight'));
  return list;
}

/* ── Messages the user can send (always user-initiated) ─────────────────── */

export interface MessageInput {
  /** Null for a general message sent outside an alert (quick-help button). */
  hazard: EmergencyHazard | null;
  location: string;
  link: string;
  precise: boolean;
  drill: boolean;
  needs: AccessNeed[];
  aids: MobilityAid[];
}

const tag = (drill: boolean) => (drill ? t('[LATIHAN — bukan keadaan darurat] ', '[DRILL — not an emergency] ') : '');
const where = (i: MessageInput) =>
  `${t('Lokasi saya', 'My location')}${i.precise ? ' (GPS)' : t(' (perkiraan)', ' (approximate)')}: ${i.link}`;

const noun = (i: MessageInput) => (i.hazard ? EMERGENCY[i.hazard].noun : t('bahaya', 'hazard'));

export function notifyMessage(i: MessageInput) {
  return [
    `${tag(i.drill)}⚠️ SiagaAI: ${t(`Ada peringatan ${noun(i)} di sekitar saya (${i.location}).`, `There is a ${noun(i)} warning near me (${i.location}).`)}`,
    t('Saya sudah menerima peringatan dan sedang mengikuti langkah keselamatan.', 'I have received the alert and am following the safety steps.'),
    where(i),
    t('Mohon hubungi saya.', 'Please get in touch with me.'),
  ].join('\n');
}

export function helpMessage(i: MessageInput) {
  const lines = [
    `${tag(i.drill)}🆘 SiagaAI: ${t('Saya BUTUH BANTUAN EVAKUASI.', 'I NEED HELP TO EVACUATE.')}`,
    i.hazard ? `${t('Bahaya', 'Hazard')}: ${noun(i)} (${i.location})` : `${t('Area', 'Area')}: ${i.location}`,
    where(i),
  ];
  if (i.aids.length) lines.push(`${t('Alat bantu', 'Mobility aids')}: ${i.aids.map(aidLabel).join(', ')}`);
  lines.push(t('Mohon segera datang atau hubungi saya. Bila tidak bisa, tolong hubungi 112.', 'Please come or contact me now. If you cannot, please call 112.'));
  return lines.join('\n');
}

export function safeMessage(i: MessageInput) {
  return [
    `${tag(i.drill)}✅ SiagaAI: ${t('Saya sudah aman.', 'I am safe.')}`,
    i.hazard ? t(`(Peringatan ${noun(i)} di ${i.location})`, `(${noun(i)} warning in ${i.location})`) : `(${i.location})`,
    where(i),
    t('Terima kasih.', 'Thank you.'),
  ].join('\n');
}
