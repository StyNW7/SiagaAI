import { Accessibility, Brain, EarOff, EyeOff, type LucideIcon } from 'lucide-react';
import { t } from '@/lib/i18n';
import type { AccessNeed, MobilityAid } from './store';

export interface NeedMeta {
  value: AccessNeed;
  icon: LucideIcon;
  readonly label: string;
  readonly short: string;
  readonly description: string;
  /** What changes for this user, as three short bullets. */
  readonly gets: string[];
  /** Accent used for the card / badge. */
  color: string;
  soft: string;
}

export const NEEDS: NeedMeta[] = [
  {
    value: 'deaf',
    icon: EarOff,
    get label() {
      return t('Tuli / Gangguan Pendengaran', 'Deaf / Hard of hearing');
    },
    get short() {
      return t('Tuli', 'Deaf');
    },
    get description() {
      return t('Peringatan lewat layar & getaran, bukan suara.', 'Alerts by screen & vibration, not sound.');
    },
    get gets() {
      return [
        t('Layar merah besar bertuliskan BAHAYA', 'Big red screen that says DANGER'),
        t('Getar berulang sampai Anda menekan “Saya Mengerti”', 'Repeating vibration until you tap “I understand”'),
        t('Langkah evakuasi bergambar & pesan WhatsApp ke pendamping', 'Picture-based steps & a WhatsApp message to your companion'),
      ];
    },
    color: '#3478C6',
    soft: 'var(--risk-low-soft)',
  },
  {
    value: 'blind',
    icon: EyeOff,
    get label() {
      return t('Netra / Penglihatan Rendah', 'Blind / Low vision');
    },
    get short() {
      return t('Netra', 'Blind / low vision');
    },
    get description() {
      return t('Peringatan dibacakan suara, tombol besar.', 'Alerts read aloud, large buttons.');
    },
    get gets() {
      return [
        t('Suara: “Bahaya! Ada peringatan banjir di sekitar Anda”', 'Voice: “Danger! There is a flood warning near you”'),
        t('Langkah evakuasi dibacakan satu per satu, tombol Ulangi', 'Evacuation steps read one by one, with a Repeat button'),
        t('Ramah pembaca layar & satu ketukan untuk menelepon pendamping', 'Screen-reader friendly & one tap to call your companion'),
      ];
    },
    color: '#6F63B5',
    soft: 'color-mix(in oklab, #6F63B5 12%, var(--color-surface))',
  },
  {
    value: 'physical',
    icon: Accessibility,
    get label() {
      return t('Disabilitas Fisik', 'Physical disability');
    },
    get short() {
      return t('Fisik', 'Physical');
    },
    get description() {
      return t('Peringatan lebih awal & bantuan evakuasi.', 'Earlier alerts & evacuation help.');
    },
    get gets() {
      return [
        t('Peringatan “Bersiap” lebih awal, sebelum kondisi memburuk', 'Earlier “Get ready” alerts, before things get worse'),
        t('Daftar barang & alat bantu yang perlu dibawa', 'A list of items & mobility aids to bring'),
        t('Tombol “Butuh Bantuan Evakuasi” berisi lokasi & alat bantu', 'A “I need evacuation help” button with your location & aids'),
      ];
    },
    color: '#208A61',
    soft: 'var(--risk-safe-soft)',
  },
  {
    value: 'intellectual',
    icon: Brain,
    get label() {
      return t('Disabilitas Intelektual', 'Intellectual disability');
    },
    get short() {
      return t('Intelektual', 'Intellectual');
    },
    get description() {
      return t('Kalimat pendek, gambar besar, satu langkah.', 'Short sentences, big pictures, one step.');
    },
    get gets() {
      return [
        t('Gambar besar, suara & kalimat pendek: “Ada banjir. Telepon Ibu.”', 'Big picture, voice & short sentence: “There is a flood. Call Mum.”'),
        t('Ketuk foto pendamping untuk langsung menelepon', 'Tap your companion’s photo to call them'),
        t('Satu langkah per layar, lalu tombol “Saya Sudah Aman”', 'One step per screen, then an “I am safe” button'),
      ];
    },
    color: '#D9822B',
    soft: 'var(--risk-moderate-soft)',
  },
];

export const NEED_BY: Record<AccessNeed, NeedMeta> = Object.fromEntries(NEEDS.map((n) => [n.value, n])) as Record<
  AccessNeed,
  NeedMeta
>;

export const AIDS: { value: MobilityAid; readonly label: string }[] = [
  {
    value: 'wheelchair',
    get label() {
      return t('Kursi roda', 'Wheelchair');
    },
  },
  {
    value: 'crutches',
    get label() {
      return t('Kruk', 'Crutches');
    },
  },
  {
    value: 'walker',
    get label() {
      return t('Walker', 'Walker');
    },
  },
  {
    value: 'cane',
    get label() {
      return t('Tongkat', 'Cane / white cane');
    },
  },
  {
    value: 'prosthetic',
    get label() {
      return t('Kaki/tangan palsu', 'Prosthesis');
    },
  },
  {
    value: 'oxygen',
    get label() {
      return t('Tabung oksigen', 'Oxygen tank');
    },
  },
];

export const aidLabel = (a: MobilityAid) => AIDS.find((x) => x.value === a)?.label ?? a;

/** Relation suggestions for the companion form. */
export const RELATIONS = () => [
  t('Ibu', 'Mum'),
  t('Ayah', 'Dad'),
  t('Kakak', 'Sibling'),
  t('Pasangan', 'Partner'),
  t('Teman', 'Friend'),
  t('Tetangga', 'Neighbour'),
];
