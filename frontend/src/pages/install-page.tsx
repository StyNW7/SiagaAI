import { ArrowLeft, ArrowUpRight, BellRing, Check, HeartHandshake, ShieldCheck, WifiOff } from 'lucide-react';
import { Link } from 'react-router';
import { Ara } from '@/components/common/ara';
import { Logo, NusantaraBackdrop } from '@/components/common/brand';
import { Button } from '@/components/ui/button';
import { InstallButton, InstallGuide } from '@/features/pwa/install-prompt';
import { PreferenceToggles } from '@/features/preferences/toggles';
import { useDocumentTitle } from '@/hooks/use-misc';
import { t } from '@/lib/i18n';

/** Shareable install page (`/unduh`, `/install`) — the target of QR codes and "Unduh Aplikasi" links. */
export default function InstallPage() {
  useDocumentTitle(t('Unduh Aplikasi', 'Download App'));
  return (
    <div className="relative min-h-safe-screen overflow-x-clip bg-canvas">
      <NusantaraBackdrop />
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[640px] bg-[radial-gradient(50%_50%_at_75%_30%,rgb(215_25_32/0.08),transparent_70%)]"
        aria-hidden
      />
      <header className="relative mx-auto flex max-w-[1200px] items-center gap-3 px-5 pt-[calc(var(--safe-top)+1.25rem)] sm:px-8">
        <Link to="/" aria-label="SiagaAI">
          <Logo />
        </Link>
        <div className="ml-auto flex items-center gap-2">
          <PreferenceToggles className="hidden gap-1.5 sm:flex" />
          <Button asChild variant="ghost" size="sm" className="rounded-full">
            <Link to="/">
              <ArrowLeft /> {t('Beranda', 'Home')}
            </Link>
          </Button>
        </div>
      </header>

      <main className="relative mx-auto grid max-w-[1200px] gap-10 px-5 pb-20 pt-10 sm:px-8 lg:grid-cols-12 lg:gap-12 lg:pt-16">
        <section className="animate-fade-up lg:col-span-6">
          <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/80 px-3 py-1 font-mono text-[10.5px] uppercase tracking-[0.08em] text-brand shadow-soft backdrop-blur">
            <span className="size-1.5 rounded-full bg-brand" /> {t('Aplikasi gratis', 'Free app')}
          </p>
          <h1 className="text-balance mt-6 text-[40px] font-extrabold leading-[1.04] tracking-[-0.04em] sm:text-[54px]">
            {t('Siaga di saku,', 'Prepared in your pocket,')}{' '}
            <span className="text-brand">{t('bahkan tanpa sinyal.', 'even without signal.')}</span>
          </h1>
          <p className="text-pretty mt-5 max-w-lg text-[16.5px] leading-relaxed text-neutral-600">
            {t(
              'Pasang SiagaAI langsung dari browser — tanpa Play Store atau App Store. Ringan, otomatis diperbarui, dan rencana aksimu tetap bisa dibuka saat offline.',
              'Install SiagaAI straight from your browser — no Play Store or App Store. Lightweight, always up to date, and your action plan still opens offline.',
            )}
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <InstallButton size="lg" className="h-[52px] px-7 text-[15px]" />
            <Button asChild size="lg" variant="secondary" className="h-[52px] px-7 text-[15px]">
              <Link to="/app">
                {t('Pakai di browser saja', 'Just use it in the browser')} <ArrowUpRight />
              </Link>
            </Button>
          </div>
          <ul className="mt-10 grid gap-3 sm:grid-cols-2">
            {(
              [
                [WifiOff, t('Offline-first', 'Offline-first'), t('Rencana aksi & tas siaga tersedia tanpa internet.', 'Action plan & go-bag available without internet.')],
                [BellRing, t('Notifikasi peringatan', 'Alert notifications'), t('Kabar penting untuk lokasimu, langsung di HP.', 'Important news for your location, right on your phone.')],
                [HeartHandshake, t('Lacak keluarga', 'Family tracking'), t('Lihat lokasi & status aman anggota keluarga.', 'See family members’ location & safety status.')],
                [ShieldCheck, t('Privasi terjaga', 'Privacy first'), t('Tanpa iklan. GPS tidak disimpan tanpa izinmu.', 'No ads. GPS is never stored without your consent.')],
              ] as const
            ).map(([Icon, title, text]) => (
              <li key={title} className="flex gap-3 rounded-2xl border border-line bg-surface/80 p-4 backdrop-blur">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
                  <Icon className="size-[18px]" aria-hidden />
                </span>
                <span>
                  <span className="block text-[14px] font-bold">{title}</span>
                  <span className="mt-0.5 block text-[12.5px] leading-snug text-muted">{text}</span>
                </span>
              </li>
            ))}
          </ul>
          <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 font-mono text-[11px] uppercase tracking-[0.06em] text-muted">
            {['Android', 'iPhone · iPad', 'Windows · macOS', 'ChromeOS'].map((item) => (
              <li key={item} className="flex items-center gap-1.5">
                <Check className="size-3.5 text-risk-safe" strokeWidth={2.6} /> {item}
              </li>
            ))}
          </ul>
        </section>

        <section className="relative lg:col-span-6" aria-label={t('Panduan pemasangan', 'Installation guide')}>
          <div className="relative rounded-[24px] border border-line bg-surface p-5 shadow-float sm:p-7">
            <div className="mb-5 flex items-end gap-3">
              <div className="min-w-0 flex-1">
                <h2 className="text-[19px] font-bold tracking-[-0.02em]">{t('Pasang dalam 3 langkah', 'Install in 3 steps')}</h2>
                <p className="mt-1 text-[13.5px] text-muted">
                  {t('Kami mendeteksi perangkatmu otomatis — atau pilih sendiri di bawah.', 'We detect your device automatically — or pick it below.')}
                </p>
              </div>
              <Ara pose="hero-wave" size={88} className="-my-2 hidden shrink-0 sm:block" />
            </div>
            <InstallGuide benefits={false} />
          </div>
        </section>
      </main>
    </div>
  );
}
