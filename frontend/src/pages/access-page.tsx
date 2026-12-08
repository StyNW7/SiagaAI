import { Check, HandHeart, Lock, MapPin, ShieldCheck, Trash2, UserRound } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router';
import { toast } from 'sonner';
import { Ara } from '@/components/common/ara';
import { NusantaraBackdrop } from '@/components/common/brand';
import { PageHeader } from '@/components/common/layout-bits';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/primitives';
import { NeedBadge } from '@/features/access/components';
import {
  AidPicker,
  CompanionForm,
  DrillLauncher,
  NeedPicker,
  PermissionsPanel,
  PhonePreview,
  PrefsPanel,
} from '@/features/access/setup-sections';
import { useAccessStore } from '@/features/access/store';
import { LocationPicker } from '@/features/location/location-picker';
import { useDocumentTitle } from '@/hooks/use-misc';
import { useActiveLocation } from '@/hooks/use-siaga-data';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';

export default function AccessPage() {
  useDocumentTitle(t('Mode Disabilitas', 'Accessibility Mode'));
  const needs = useAccessStore((s) => s.needs);
  const companion = useAccessStore((s) => s.companion);
  const lastDrillAt = useAccessStore((s) => s.lastDrillAt);
  const reset = useAccessStore((s) => s.reset);
  const location = useActiveLocation();
  const { hash } = useLocation();
  const [picker, setPicker] = useState(false);
  const active = needs.length > 0;

  useEffect(() => {
    if (!hash) return;
    const id = setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }), 250);
    return () => clearTimeout(id);
  }, [hash]);

  const checks = [
    { done: active, label: t('Kebutuhan dipilih', 'Needs chosen'), href: '#kebutuhan' },
    { done: !!companion, label: t('Pendamping tersimpan', 'Companion saved'), href: '#pendamping' },
    { done: location.source !== 'default', label: t('Lokasi dipilih', 'Location chosen'), href: '#lokasi' },
    { done: !!lastDrillAt, label: t('Latihan dicoba', 'Drill tried'), href: '#latihan' },
  ];
  const done = checks.filter((c) => c.done).length;

  return (
    <div>
      <PageHeader
        eyebrow={
          <span className="inline-flex items-center gap-1.5">
            <HandHeart className="size-3.5" /> {t('Mode Disabilitas · Siaga untuk semua', 'Accessibility Mode · Ready for everyone')}
          </span>
        }
        title={t('Peringatan yang bisa dipahami semua orang', 'Alerts everyone can understand')}
        description={t(
          'SiagaAI memastikan setiap orang menerima peringatan bencana dengan cara yang bisa mereka pahami dan tindak lanjuti — lewat layar, getar, suara, atau satu langkah sederhana, bersama pendamping.',
          'SiagaAI makes sure everyone receives disaster alerts in a way they can understand and act on — by screen, vibration, voice or one simple step, together with a companion.',
        )}
        mascot="family"
        actions={
          <span
            className={cn(
              'inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-[13px] font-semibold ring-1 ring-inset',
              active
                ? 'bg-[var(--risk-safe-soft)] text-[var(--risk-safe-text)] ring-risk-safe/25'
                : 'bg-neutral-100 text-muted ring-line',
            )}
          >
            <span className="relative flex size-2">
              {active && <span className="absolute inset-0 animate-ping rounded-full bg-risk-safe/60" />}
              <span className={cn('relative size-2 rounded-full', active ? 'bg-risk-safe' : 'bg-neutral-400')} />
            </span>
            {active ? t('Mode aktif', 'Mode on') : t('Belum aktif', 'Not active')}
          </span>
        }
      />

      {/* Readiness */}
      <section
        aria-label={t('Kesiapan Mode Disabilitas', 'Accessibility Mode readiness')}
        className="relative mb-6 overflow-hidden rounded-[18px] border border-line bg-surface shadow-soft"
      >
        <NusantaraBackdrop batik={false} />
        <div className="relative grid gap-5 p-5 sm:p-6 lg:grid-cols-[auto_1fr] lg:items-center lg:gap-8">
          <div className="flex items-center gap-4">
            <ReadinessRing value={done} total={checks.length} />
            <div>
              <p className="data-label">{t('Kesiapan', 'Readiness')}</p>
              <p className="mt-0.5 text-[18px] font-bold leading-tight tracking-[-0.02em]">
                {done === checks.length
                  ? t('Semua siap', 'All set')
                  : t(`${checks.length - done} langkah lagi`, `${checks.length - done} steps to go`)}
              </p>
              {active && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {needs.map((n) => (
                    <NeedBadge key={n} need={n} />
                  ))}
                </div>
              )}
            </div>
          </div>
          <ol className="grid grid-cols-2 gap-2 md:grid-cols-4">
            {checks.map((c, i) => (
              <li key={c.label}>
                <a
                  href={c.href}
                  className={cn(
                    'flex h-full items-center gap-2.5 rounded-xl border px-3 py-2.5 text-[13px] font-semibold transition-colors',
                    c.done
                      ? 'border-risk-safe/25 bg-[var(--risk-safe-soft)] text-[var(--risk-safe-text)]'
                      : 'border-line bg-raised text-neutral-700 hover:border-line-strong',
                  )}
                >
                  <span
                    className={cn(
                      'grid size-6 shrink-0 place-items-center rounded-full font-mono text-[11px] font-bold',
                      c.done ? 'bg-risk-safe text-white' : 'bg-surface text-muted ring-1 ring-line',
                    )}
                  >
                    {c.done ? <Check className="size-3.5" strokeWidth={3} /> : i + 1}
                  </span>
                  <span className="leading-tight">{c.label}</span>
                </a>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-12 lg:gap-6 [&>*]:min-w-0">
        <div className="space-y-5 lg:col-span-7 xl:col-span-8">
          <SetupSection
            id="kebutuhan"
            n={1}
            done={active}
            title={t('Apakah kamu butuh bantuan khusus?', 'Do you need any special support?')}
            description={t(
              'Boleh pilih lebih dari satu. Tidak perlu diagnosis medis — cukup pilih cara yang paling membantu.',
              'You can pick more than one. No medical diagnosis needed — just choose what helps most.',
            )}
          >
            <NeedPicker />
            {needs.includes('physical') && (
              <div className="mt-5 rounded-2xl border border-line bg-raised p-4 animate-fade-up">
                <p className="text-[14px] font-semibold">{t('Alat bantu yang kamu gunakan', 'Mobility aids you use')}</p>
                <p className="mb-3 mt-0.5 text-[12.5px] text-muted">
                  {t('Masuk ke daftar barang bawaan & pesan bantuan evakuasi.', 'Added to your bring-list & evacuation-help message.')}
                </p>
                <AidPicker />
              </div>
            )}
          </SetupSection>

          <SetupSection
            id="pendamping"
            n={2}
            done={!!companion}
            title={t('Kontak pendamping', 'Companion contact')}
            description={t(
              'Keluarga, teman, atau tetangga yang membantu saat evakuasi. Saat ada bahaya, kamu bisa menelepon atau mengirim lokasi lewat WhatsApp dengan satu ketukan.',
              'Family, a friend or a neighbour who helps you evacuate. When there is danger, you can call them or send your location on WhatsApp with one tap.',
            )}
          >
            <CompanionForm />
          </SetupSection>

          <SetupSection
            id="cara"
            n={3}
            done={active}
            title={t('Cara peringatan disampaikan', 'How alerts reach you')}
            description={t(
              'Sudah disesuaikan otomatis dari kebutuhanmu. Ubah sesukamu — getar & suara tidak pernah menjadi satu-satunya penanda.',
              'Already tuned to your needs. Change anything — vibration & voice are never the only cue.',
            )}
          >
            <PrefsPanel />
          </SetupSection>

          <SetupSection
            id="lokasi"
            n={4}
            done={location.source !== 'default'}
            title={t('Lokasi & izin perangkat', 'Location & device permissions')}
            description={t(
              'Peringatan aksesibel hanya muncul untuk lokasi yang kamu pilih. Dukungan suara, getar & notifikasi bergantung pada perangkat.',
              'Accessible alerts only show for the location you chose. Voice, vibration & notification support depends on the device.',
            )}
          >
            <button
              type="button"
              onClick={() => setPicker(true)}
              className="mb-2 flex w-full items-center gap-3 rounded-xl border border-line bg-raised p-3.5 text-left transition-colors hover:border-line-strong"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
                <MapPin className="size-5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14.5px] font-semibold">{location.name}</span>
                <span className="block text-[12.5px] text-muted">
                  {location.source === 'default'
                    ? t('Lokasi bawaan — pilih lokasimu agar peringatan aktif', 'Default location — choose yours to turn alerts on')
                    : location.region || 'Indonesia'}
                </span>
              </span>
              <span className="text-[13px] font-semibold text-brand">{t('Ubah', 'Change')}</span>
            </button>
            <PermissionsPanel />
          </SetupSection>
        </div>

        <aside className="space-y-5 lg:col-span-5 xl:col-span-4">
          <div className="space-y-5 lg:sticky lg:top-24">
            {/* Drill CTA first: the sticky column is taller than most laptop screens, so the
                button must sit near its top to stay reachable while the left column scrolls. */}
            <Card id="latihan" className="overflow-hidden">
              <CardContent className="border-b border-line pt-5">
                <p className="text-[16px] font-bold">{t('Latihan peringatan', 'Alert drill')}</p>
                <p className="mb-4 mt-0.5 text-[13px] leading-relaxed text-muted">
                  {t(
                    'Coba alurnya sekarang supaya tidak bingung saat darurat. Ajak pendamping berlatih bersama.',
                    'Try the flow now so it feels familiar in an emergency. Practise together with your companion.',
                  )}
                </p>
                <DrillLauncher locationName={location.name} />
              </CardContent>
              <div className="relative bg-[linear-gradient(180deg,var(--color-raised),var(--color-surface))] px-5 pb-6 pt-6">
                <p className="data-label text-center">{t('Pratinjau peringatan', 'Alert preview')}</p>
                <div className="mt-5">
                  <PhonePreview />
                </div>
              </div>
            </Card>

            <Card>
              <CardContent className="pt-5">
                <p className="flex items-center gap-2 text-[15px] font-bold">
                  <Lock className="size-4 text-risk-safe" aria-hidden /> {t('Privasi kamu', 'Your privacy')}
                </p>
                <ul className="mt-3 space-y-2.5">
                  {[
                    t('Sukarela — semua fitur inti tetap bisa dipakai tanpa ini.', 'Voluntary — every core feature works without it.'),
                    t('Tanpa diagnosis medis, hanya preferensi cara menerima info.', 'No medical diagnosis, only how you prefer to receive info.'),
                    t('Disimpan hanya di perangkat ini, tidak dikirim ke server.', 'Stored only on this device, never sent to the server.'),
                    t('AI hanya menerima kategori kebutuhan — tanpa nama atau nomor.', 'The AI only gets need categories — never names or numbers.'),
                    t('Lokasi dikirim ke pendamping hanya saat kamu menekan tombolnya.', 'Your location goes to your companion only when you tap the button.'),
                  ].map((x) => (
                    <li key={x} className="flex gap-2.5 text-[13px] leading-snug text-neutral-700">
                      <ShieldCheck className="mt-0.5 size-4 shrink-0 text-risk-safe" aria-hidden />
                      {x}
                    </li>
                  ))}
                </ul>
                {(active || companion) && (
                  <Button
                    variant="secondary"
                    size="sm"
                    className="mt-4 w-full"
                    onClick={() => {
                      reset();
                      toast.success(t('Data Mode Disabilitas dihapus', 'Accessibility Mode data deleted'));
                    }}
                  >
                    <Trash2 /> {t('Hapus data Mode Disabilitas', 'Delete Accessibility Mode data')}
                  </Button>
                )}
              </CardContent>
            </Card>

            {!active && (
              <div className="flex items-end gap-3 rounded-[18px] border border-dashed border-line-strong p-4">
                <Ara pose="wave" size={84} />
                <p className="mb-2 text-[13px] leading-snug text-muted">
                  <UserRound className="mr-1 inline size-3.5" aria-hidden />
                  {t(
                    'Mendaftarkan orang lain? Isi bersama mereka — pilihan bisa diubah kapan saja.',
                    'Setting this up for someone else? Fill it in together — choices can be changed anytime.',
                  )}
                </p>
              </div>
            )}
          </div>
        </aside>
      </div>
      <LocationPicker open={picker} onOpenChange={setPicker} />
    </div>
  );
}

function SetupSection({
  id,
  n,
  done,
  title,
  description,
  children,
}: {
  id: string;
  n: number;
  done: boolean;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <Card id={id} className="scroll-mt-24">
      <div className="flex items-start gap-4 px-5 pb-4 pt-5 sm:px-6 sm:pt-6">
        <span
          className={cn(
            'grid size-9 shrink-0 place-items-center rounded-full font-mono text-[13px] font-bold transition-colors',
            done ? 'bg-risk-safe text-white' : 'bg-inverse text-on-inverse',
          )}
          aria-hidden
        >
          {done ? <Check className="size-4" strokeWidth={3} /> : String(n).padStart(2, '0')}
        </span>
        <div className="min-w-0">
          <h2 className="text-[18px] font-bold leading-snug tracking-[-0.02em]">{title}</h2>
          <p className="mt-1 text-[13.5px] leading-relaxed text-muted">{description}</p>
        </div>
      </div>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function ReadinessRing({ value, total }: { value: number; total: number }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  const pct = value / total;
  return (
    <div className="relative grid size-[68px] shrink-0 place-items-center">
      <svg viewBox="0 0 64 64" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="32" cy="32" r={r} fill="none" stroke="var(--color-line)" strokeWidth="6" />
        <circle
          cx="32"
          cy="32"
          r={r}
          fill="none"
          stroke={pct === 1 ? 'var(--color-risk-safe)' : 'var(--color-brand)'}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <span className="display-metric text-[19px]">
        {value}
        <span className="text-[12px] text-subtle">/{total}</span>
      </span>
    </div>
  );
}
