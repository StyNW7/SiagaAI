import { ArrowLeft, ArrowRight, Check, Loader2, LocateFixed, Lock, MapPin } from 'lucide-react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { useEffect, useState } from 'react';
import { Ara, type AraPose } from '@/components/common/ara';
import { Button } from '@/components/ui/button';
import { CITY_BY_SLUG, EXPLORE_PRESETS } from '@/data/cities';
import { Chip } from '@/features/location/location-picker';
import {
  ACTIVITIES,
  ChoiceRow,
  EXPOSURES,
  OCCUPATIONS,
  TRANSPORTS,
} from '@/features/profile/profile-quick-edit';
import { useGeolocation } from '@/hooks/use-geolocation';
import { NEED_BY } from '@/features/access/meta';
import { CompanionForm, NeedPicker } from '@/features/access/setup-sections';
import { useAccessStore } from '@/features/access/store';
import { cn } from '@/lib/utils';
import { t } from '@/lib/i18n';
import { useLocationStore, useProfileStore, useSettings } from '@/stores';
import type { PersonalProfile } from '@/types/domain';

const KEY = 'siaga.onboarded';
type StepId = 'location' | 'access' | 'companion' | 'activity' | 'exposure' | 'ready';

const steps = (withCompanion: boolean): { id: StepId; title: string; text: string; pose: AraPose }[] =>
  [
    {
      id: 'location' as const,
      title: t('Di mana lokasimu?', 'Where are you?'),
      text: t('Risiko dihitung untuk titik ini. GPS tidak disimpan.', 'Risk is calculated for this point. GPS is not stored.'),
      pose: 'map' as const,
    },
    {
      id: 'access' as const,
      title: t('Butuh bantuan khusus?', 'Need any special support?'),
      text: t(
        'Opsional. Peringatan akan disampaikan dengan cara yang paling mudah kamu pahami.',
        'Optional. Alerts will reach you in the way that is easiest for you.',
      ),
      pose: 'family' as const,
    },
    {
      id: 'companion' as const,
      title: t('Siapa pendampingmu?', 'Who is your companion?'),
      text: t('Keluarga, teman, atau tetangga yang membantu evakuasi.', 'Family, a friend or a neighbour who helps you evacuate.'),
      pose: 'radio' as const,
    },
    {
      id: 'activity' as const,
      title: t('Aktivitas harianmu', 'Your daily activity'),
      text: t('Pekerjaan & transportasi mengubah paparan.', 'Occupation & transport change your exposure.'),
      pose: 'tablet' as const,
    },
    {
      id: 'exposure' as const,
      title: t('Seberapa sering di luar?', 'How often are you outdoors?'),
      text: t('Dipakai untuk menyesuaikan skor personal.', 'Used to tailor your personal score.'),
      pose: 'explain' as const,
    },
    {
      id: 'ready' as const,
      title: t('Kamu siap!', "You're all set!"),
      text: t('Dashboard sudah disesuaikan untukmu.', 'Your dashboard has been tailored for you.'),
      pose: 'success' as const,
    },
  ].filter((s) => s.id !== 'companion' || withCompanion);

const REQUEST = 'siaga.onboarding.request';
export const markOnboarded = () => {
  localStorage.setItem(KEY, '1');
  localStorage.removeItem(REQUEST);
};
/** Ask the app shell to show onboarding on next load (e.g. right after sign-up). */
export const requestOnboarding = () => localStorage.setItem(REQUEST, '1');

/**
 * Skippable onboarding (location → special-support needs → [companion] → daily context →
 * exposure → ready). The companion step only appears when a Mode Disabilitas need is chosen.
 * Opens on first app visit when neither a location nor a profile has been set,
 * or right after sign-up (sign-up clears the flag).
 */
export function Onboarding() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const current = useLocationStore((s) => s.current);
  const setCurrent = useLocationStore((s) => s.setCurrent);
  const customized = useProfileStore((s) => s.customized);
  const profile = useProfileStore((s) => s.profile);
  const update = useProfileStore((s) => s.update);
  const setScenario = useSettings((s) => s.setScenario);
  const { locate, busy } = useGeolocation();
  const needs = useAccessStore((s) => s.needs);
  const companion = useAccessStore((s) => s.companion);

  useEffect(() => {
    const requested = !!localStorage.getItem(REQUEST);
    const fresh = !localStorage.getItem(KEY) && !customized && (!current || current.source === 'default');
    if (!requested && !fresh) return;
    const timer = setTimeout(() => setOpen(true), 600);
    return () => clearTimeout(timer);
    // Decide once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const close = () => {
    markOnboarded();
    setOpen(false);
  };
  const set =
    <K extends keyof PersonalProfile>(k: K) =>
    (v: PersonalProfile[K]) =>
      update({ [k]: v } as Partial<PersonalProfile>);

  const pickCity = (slug: string) => {
    const c = CITY_BY_SLUG[slug];
    if (!c) return;
    setScenario(null);
    setCurrent({
      id: `preset-${c.slug}`,
      name: c.name,
      region: c.province,
      provinceCode: c.provinceCode,
      lat: c.lat,
      lon: c.lon,
      source: 'preset',
    });
  };

  const STEPS = steps(needs.length > 0);
  const s = STEPS[Math.min(step, STEPS.length - 1)];
  const last = step === STEPS.length - 1;
  const locationChosen = current && current.source !== 'default';

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(o) => (o ? setOpen(true) : close())}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[60] bg-[#141413]/35 dark:bg-black/65 backdrop-blur-[3px] data-[state=open]:animate-fade-in" />
        {/* Flex column: stepper + footer stay pinned, only the body scrolls. On sm+ the height is capped
            so the dialog (offset 6vh from the top) always fits short laptop viewports (~650px). */}
        <DialogPrimitive.Content className="fixed inset-x-0 bottom-0 z-[61] flex max-h-[calc(92dvh-var(--safe-top))] flex-col overflow-hidden rounded-t-[22px] border border-line bg-surface shadow-float focus:outline-none data-[state=open]:animate-sheet-up sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-[6dvh] sm:max-h-[88dvh] sm:w-[560px] sm:-translate-x-1/2 sm:rounded-[20px]">
          {/* Stepper */}
          <div className="flex shrink-0 items-center gap-2 border-b border-line px-6 py-4">
            {STEPS.map((_, i) => (
              <span
                key={i}
                className={cn(
                  'h-1.5 flex-1 rounded-full transition-colors duration-300',
                  i <= step ? 'bg-brand' : 'bg-neutral-200',
                )}
              />
            ))}
            <span className="ml-2 font-mono text-[11px] text-subtle">
              {String(step + 1).padStart(2, '0')}/{String(STEPS.length).padStart(2, '0')}
            </span>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin px-6 pb-6 pt-5 sm:px-8">
            <div className="flex items-end gap-4">
              <Ara pose={s.pose} size={110} key={s.pose} className="animate-fade-up" />
              <div className="pb-2">
                <DialogPrimitive.Title className="text-[22px] font-bold leading-tight tracking-[-0.025em]">
                  {s.title}
                </DialogPrimitive.Title>
                <DialogPrimitive.Description className="mt-1 text-[14px] text-muted">
                  {s.text}
                </DialogPrimitive.Description>
              </div>
            </div>

            <div key={step} className="mt-6 min-h-[190px] animate-fade-up">
              {s.id === 'location' && (
                <div className="space-y-4">
                  <Button
                    variant="secondary"
                    className="w-full justify-start"
                    onClick={() => void locate()}
                    disabled={busy}
                  >
                    {busy ? <Loader2 className="animate-spin" /> : <LocateFixed className="text-brand" />}{' '}
                    {t('Gunakan lokasi saya (GPS)', 'Use my location (GPS)')}
                  </Button>
                  <div>
                    <p className="data-label mb-2">{t('Atau pilih kota', 'Or choose a city')}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {EXPLORE_PRESETS.map((p) => {
                        const c = CITY_BY_SLUG[p.slug];
                        return (
                          <Chip
                            key={p.slug}
                            active={current?.id === `preset-${p.slug}`}
                            onClick={() => pickCity(p.slug)}
                          >
                            {c.name}
                          </Chip>
                        );
                      })}
                    </div>
                  </div>
                  {locationChosen && (
                    <p className="flex items-center gap-2 rounded-lg bg-[var(--risk-safe-soft)] px-3 py-2 text-[13px] font-semibold text-[var(--risk-safe-text)]">
                      <MapPin className="size-4" /> {current.name}
                      {current.region ? `, ${current.region}` : ''}
                    </p>
                  )}
                </div>
              )}
              {s.id === 'access' && (
                <div className="space-y-3">
                  <NeedPicker compact />
                  <p className="flex items-start gap-2 text-[12px] leading-snug text-muted">
                    <Lock className="mt-0.5 size-3.5 shrink-0 text-risk-safe" aria-hidden />
                    {t(
                      'Boleh lebih dari satu, atau lewati. Tanpa diagnosis medis, disimpan hanya di perangkat ini.',
                      'Pick several, or skip. No medical diagnosis, stored only on this device.',
                    )}
                  </p>
                </div>
              )}
              {s.id === 'companion' && <CompanionForm compact onSaved={() => setStep((n) => n + 1)} />}
              {s.id === 'activity' && (
                <div className="space-y-5">
                  <ChoiceRow
                    label={t('Pekerjaan', 'Occupation')}
                    options={OCCUPATIONS}
                    value={profile.occupation}
                    onChange={set('occupation')}
                  />
                  <ChoiceRow
                    label={t('Transportasi harian', 'Daily transport')}
                    options={TRANSPORTS}
                    value={profile.transport}
                    onChange={set('transport')}
                  />
                </div>
              )}
              {s.id === 'exposure' && (
                <div className="space-y-5">
                  <ChoiceRow
                    label={t('Paparan luar ruang', 'Outdoor exposure')}
                    options={EXPOSURES}
                    value={profile.exposure}
                    onChange={set('exposure')}
                  />
                  <ChoiceRow
                    label={t('Aktivitas harian', 'Daily activity')}
                    options={ACTIVITIES}
                    value={profile.activity}
                    onChange={set('activity')}
                  />
                </div>
              )}
              {s.id === 'ready' && (
                <ul className="space-y-2.5">
                  {[
                    current ? `${t('Lokasi', 'Location')}: ${current.name}` : t('Lokasi bawaan', 'Default location'),
                    `${OCCUPATIONS.find((o) => o.value === profile.occupation)?.label} · ${TRANSPORTS.find((o) => o.value === profile.transport)?.label}`,
                    t(
                      `Paparan luar ruang ${EXPOSURES.find((o) => o.value === profile.exposure)?.label.toLowerCase()}`,
                      `${EXPOSURES.find((o) => o.value === profile.exposure)?.label} outdoor exposure`,
                    ),
                    ...(needs.length
                      ? [
                          `${t('Mode Disabilitas', 'Accessibility Mode')}: ${needs.map((n) => NEED_BY[n].short).join(', ')}${companion ? ` · ${t('pendamping', 'companion')} ${companion.name}` : ''}`,
                        ]
                      : []),
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-3 text-[14px] font-medium">
                      <span className="grid size-6 place-items-center rounded-full bg-risk-safe text-white">
                        <Check className="size-3.5" strokeWidth={3} />
                      </span>
                      {item}
                    </li>
                  ))}
                  <li className="pt-2 text-[13px] text-muted">
                    {t('Bisa diubah kapan saja di halaman Profil.', 'You can change this anytime on the Profile page.')}
                  </li>
                </ul>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 border-t border-line bg-raised px-6 pt-4 pb-[calc(1rem+var(--safe-bottom))]">
            {s.id === 'location' ? (
              <Button variant="ghost" onClick={close}>
                {t('Lewati', 'Skip')}
              </Button>
            ) : (
              <Button variant="ghost" onClick={() => setStep((n) => n - 1)}>
                <ArrowLeft /> {t('Kembali', 'Back')}
              </Button>
            )}
            <div className="flex-1" />
            {last ? (
              <Button onClick={close}>
                {t('Lihat dashboard', 'View dashboard')} <ArrowRight />
              </Button>
            ) : (
              <Button onClick={() => setStep((n) => n + 1)}>
                {(s.id === 'access' && !needs.length) || (s.id === 'companion' && !companion)
                  ? t('Lewati', 'Skip')
                  : t('Lanjut', 'Next')}{' '}
                <ArrowRight />
              </Button>
            )}
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
