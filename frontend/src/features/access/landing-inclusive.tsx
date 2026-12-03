import { ArrowRight, Check, LifeBuoy, Lock, PhoneCall, Repeat, Vibrate, Volume2, Waves } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Reveal } from '@/components/common/reveal';
import { Button } from '@/components/ui/button';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { NEED_BY, type NeedMeta } from './meta';

const flow = () => [
  t('Pilih kebutuhan — boleh lebih dari satu', 'Choose your needs — more than one is fine'),
  t('Isi kontak pendamping: keluarga, teman, tetangga', 'Add a companion: family, a friend, a neighbour'),
  t('Izinkan lokasi, notifikasi & getar', 'Allow location, notifications & vibration'),
  t('Peringatan muncul dengan cara yang sesuai', 'Alerts arrive in the way that fits you'),
  t('Satu ketukan: telepon atau kirim lokasi ke pendamping', 'One tap: call or send your location to your companion'),
];

/** Landing section — "Siaga untuk semua" (Mode Disabilitas). */
export function InclusiveSection() {
  return (
    <section id="inklusif" className="relative overflow-hidden py-24 sm:py-28">
      <div
        aria-hidden
        className="pointer-events-none absolute -left-40 top-20 size-[520px] rounded-full bg-[radial-gradient(circle,color-mix(in_oklab,var(--color-brand)_9%,transparent),transparent_65%)]"
      />
      <div className="relative mx-auto grid max-w-[1360px] gap-12 px-5 sm:px-8 lg:grid-cols-12 lg:gap-14">
        <Reveal className="lg:col-span-5">
          <p className="telemetry !text-brand">{t('Mode Disabilitas · Inklusif', 'Accessibility Mode · Inclusive')}</p>
          <h2 className="text-balance mt-3 text-[32px] font-bold leading-[1.1] tracking-[-0.035em] sm:text-[44px]">
            {t('Peringatan yang sampai ke semua orang.', 'Alerts that reach everyone.')}
          </h2>
          <p className="text-pretty mt-5 max-w-lg text-[16px] leading-relaxed text-muted">
            {t(
              'Tidak semua orang bisa mendengar sirene, membaca peta, atau berlari ke tempat tinggi. SiagaAI menyesuaikan cara peringatan disampaikan — dan menghubungkan pengguna dengan pendampingnya dalam satu ketukan.',
              'Not everyone can hear a siren, read a map or run to higher ground. SiagaAI adapts how alerts are delivered — and connects people with their companion in a single tap.',
            )}
          </p>
          <ol className="mt-8 space-y-3">
            {flow().map((f, i) => (
              <li key={f} className="flex items-center gap-3.5 text-[14.5px] font-medium">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-inverse font-mono text-[11px] font-bold text-on-inverse">
                  {i + 1}
                </span>
                {f}
              </li>
            ))}
          </ol>
          <div className="mt-9 flex flex-wrap gap-2.5">
            <Button asChild size="lg" className="rounded-full">
              <Link to="/app/access">
                {t('Aktifkan Mode Disabilitas', 'Turn on Accessibility Mode')} <ArrowRight />
              </Link>
            </Button>
            <Button asChild size="lg" variant="secondary" className="rounded-full">
              <Link to="/app/access#latihan">{t('Coba latihan peringatan', 'Try an alert drill')}</Link>
            </Button>
          </div>
          <p className="mt-5 flex items-start gap-2 text-[12.5px] leading-relaxed text-muted">
            <Lock className="mt-0.5 size-3.5 shrink-0 text-risk-safe" aria-hidden />
            {t(
              'Sukarela, tanpa diagnosis medis. Preferensi & kontak pendamping disimpan hanya di perangkat Anda.',
              'Voluntary, no medical diagnosis. Preferences & companion contact stay on your device only.',
            )}
          </p>
        </Reveal>

        <div className="grid content-center gap-4 sm:grid-cols-2 lg:col-span-7 lg:self-center">
          <NeedCard meta={NEED_BY.deaf} delay={0}>
            <MiniScreen>
              <p className="text-[22px] font-black leading-none tracking-[-0.03em]">{t('BAHAYA', 'DANGER')}</p>
              <p className="mt-1.5 text-[11px] font-semibold text-white/85">{t('Peringatan banjir', 'Flood warning')}</p>
              <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-white/20 px-2 py-1 text-[10px] font-bold">
                <Vibrate className="size-3 animate-[wiggle_0.5s_ease-in-out_infinite]" aria-hidden /> {t('Getar berulang', 'Repeating buzz')}
              </span>
            </MiniScreen>
          </NeedCard>
          <NeedCard meta={NEED_BY.blind} delay={80}>
            <div className="rounded-2xl border border-line bg-raised p-3.5">
              <p className="flex items-center gap-2 text-[12px] font-semibold text-ink">
                <Volume2 className="size-4 text-[#6F63B5]" aria-hidden />
                “{t('Bahaya! Ada peringatan banjir di sekitar Anda.', 'Danger! There is a flood warning near you.')}”
              </p>
              <div className="mt-3 flex gap-2">
                <span className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-inverse text-[12px] font-bold text-on-inverse">
                  <Repeat className="size-3.5" aria-hidden /> {t('Ulangi', 'Repeat')}
                </span>
                <span className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-line-strong text-[12px] font-bold">
                  <PhoneCall className="size-3.5" aria-hidden /> {t('Telepon', 'Call')}
                </span>
              </div>
            </div>
          </NeedCard>
          <NeedCard meta={NEED_BY.physical} delay={160}>
            <div className="rounded-2xl border border-line bg-raised p-3.5">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-[#B45309]">
                {t('Bersiap · lebih awal', 'Get ready · earlier')}
              </p>
              <ul className="mt-2 space-y-1">
                {[t('Kursi roda', 'Wheelchair'), t('Obat rutin', 'Medicines')].map((x) => (
                  <li key={x} className="flex items-center gap-2 text-[12px] font-medium">
                    <span className="grid size-4 place-items-center rounded bg-risk-safe text-white">
                      <Check className="size-3" strokeWidth={3} aria-hidden />
                    </span>
                    {x}
                  </li>
                ))}
              </ul>
              <span className="mt-3 flex h-9 items-center justify-center gap-1.5 rounded-xl bg-brand text-[12px] font-bold text-white">
                <LifeBuoy className="size-3.5" aria-hidden /> {t('Butuh Bantuan Evakuasi', 'I need evacuation help')}
              </span>
            </div>
          </NeedCard>
          <NeedCard meta={NEED_BY.intellectual} delay={240}>
            <div className="flex items-center gap-3 rounded-2xl border border-line bg-raised p-3.5">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[color-mix(in_oklab,#397EB8_14%,var(--color-surface))]">
                <Waves className="size-7 text-[#397EB8]" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="text-[15px] font-extrabold leading-tight">{t('Ada banjir. Telepon Ibu.', 'There is a flood. Call Mum.')}</p>
                <p className="mt-1 text-[11px] font-semibold text-muted">{t('Langkah 1 dari 4 · Sudah ✓', 'Step 1 of 4 · Done ✓')}</p>
              </div>
            </div>
          </NeedCard>
        </div>
      </div>
    </section>
  );
}

function NeedCard({ meta, children, delay }: { meta: NeedMeta; children: ReactNode; delay: number }) {
  return (
    <Reveal delay={delay}>
      <article className="hover-lift flex h-full flex-col rounded-[20px] border border-line bg-surface p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-xl text-white" style={{ background: meta.color }}>
            <meta.icon className="size-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <h3 className="text-[16px] font-bold leading-tight">{meta.label}</h3>
            <p className="mt-0.5 text-[12.5px] text-muted">{meta.description}</p>
          </div>
        </div>
        <div className="mt-5 flex-1">{children}</div>
      </article>
    </Reveal>
  );
}

function MiniScreen({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-2xl bg-[radial-gradient(120%_90%_at_50%_0%,#E3262E_0%,#A31319_60%,#5E0A0D_100%)] p-4 text-center text-white',
        className,
      )}
    >
      <span aria-hidden className="absolute inset-0 animate-alarm-flash bg-[#ff3b3b]" />
      <div className="relative">{children}</div>
    </div>
  );
}
