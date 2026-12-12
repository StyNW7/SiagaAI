import type { AgeGroup } from '@/types/domain';
import { t } from '@/lib/i18n';

export const ages = (): { value: AgeGroup; label: string }[] => [
  { value: 'infant', label: t('Balita (0–4)', 'Toddler (0–4)') },
  { value: 'child', label: t('Anak (5–12)', 'Child (5–12)') },
  { value: 'teen', label: t('Remaja (13–17)', 'Teen (13–17)') },
  { value: 'adult', label: t('Dewasa', 'Adult') },
  { value: 'elderly', label: t('Lansia (60+)', 'Older adult (60+)') },
];
export const ageLabel = (v: string) => ages().find((a) => a.value === v)?.label.split(' (')[0] ?? '';

/** Relation values are stored in Indonesian (stable keys); labels follow the active language. */
export const RELATIONS = ['Ayah', 'Ibu', 'Anak', 'Kakek', 'Nenek', 'Pasangan', 'Saudara', 'Lainnya'];
const RELATION_EN: Record<string, string> = {
  Ayah: 'Father',
  Ibu: 'Mother',
  Anak: 'Child',
  Kakek: 'Grandfather',
  Nenek: 'Grandmother',
  Pasangan: 'Partner',
  Saudara: 'Sibling',
  Lainnya: 'Other',
};
export const relationLabel = (r: string) => t(r, RELATION_EN[r] ?? r);
