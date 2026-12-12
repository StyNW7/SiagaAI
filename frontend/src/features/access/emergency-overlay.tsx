import {
  ArrowLeft,
  ArrowRight,
  Check,
  LifeBuoy,
  Loader2,
  MessageCircle,
  PhoneCall,
  Repeat,
  ShieldCheck,
  UserPlus,
  Vibrate,
  Volume2,
  X,
  type LucideIcon,
} from 'lucide-react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { Ara } from '@/components/common/ara';
import { useActiveLocation } from '@/hooks/use-siaga-data';
import { useMediaQuery } from '@/hooks/use-misc';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { CompanionAvatar } from './components';
import {
  ALARM_PATTERN,
  formatPhone,
  hasUserActivation,
  playAlarmTone,
  freshFix,
  mapsLink,
  openExternal,
  speak,
  stopSpeaking,
  stopVibration,
  telHref,
  vibrate,
  waHref,
} from './device';
import {
  bringList,
  EMERGENCY,
  helpMessage,
  notifyMessage,
  safeMessage,
  stepsFor,
  type MessageInput,
} from './emergency-content';
import { useEmergencyStore, type EmergencyAlert } from './emergency-store';
import { useAccessFlags, useAccessStore, type Companion } from './store';

type Phase = 'alarm' | 'steps' | 'contact' | 'safe';

/** Mounted once in the app shell; renders the accessible alert flow when one is raised. */
export function EmergencyOverlay() {
  const alert = useEmergencyStore((s) => s.alert);
  const close = useEmergencyStore((s) => s.close);
  if (!alert) return null;
  return <EmergencyFlow key={alert.key} alert={alert} onClose={close} />;
}

function EmergencyFlow({ alert, onClose }: { alert: EmergencyAlert; onClose: () => void }) {
  const flags = useAccessFlags();
  const companion = useAccessStore((s) => s.companion);
  const needs = useAccessStore((s) => s.needs);
  const aids = useAccessStore((s) => s.aids);
  const rate = useAccessStore((s) => s.prefs.voiceRate);
  const acknowledge = useAccessStore((s) => s.acknowledge);
  const markSafe = useAccessStore((s) => s.markSafe);
  const markDrill = useAccessStore((s) => s.markDrill);
  const location = useActiveLocation();
  const navigate = useNavigate();

  const [phase, setPhase] = useState<Phase>('alarm');
  const [stepIdx, setStepIdx] = useState(0);
  const [reading, setReading] = useState<number | null>(null);
  const [busy, setBusy] = useState<null | 'notify' | 'help' | 'safe'>(null);
  const [packed, setPacked] = useState<string[]>([]);

  const meta = EMERGENCY[alert.hazard];
  const steps = useMemo(() => stepsFor(alert.hazard, flags.physical), [alert.hazard, flags.physical]);
  const bring = useMemo(() => bringList(needs, aids), [needs, aids]);
  const prepare = alert.severity === 'prepare';
  const who = companion?.relation || companion?.name || t('pendamping', 'your companion');
  const simpleSentence = companion
    ? `${meta.simpleSentence} ${t(`Telepon ${who}.`, `Call ${who}.`)}`
    : `${meta.simpleSentence} ${t('Minta tolong orang terdekat.', 'Ask someone nearby for help.')}`;
  const headline = prepare ? t('BERSIAP', 'GET READY') : t('BAHAYA', 'DANGER');
  const command = prepare
    ? t(
        'Siapkan tas & alat bantu, kabari pendamping sekarang — jangan tunggu kondisi memburuk.',
        "Get your bag & aids ready and tell your companion now — don't wait for it to get worse.",
      )
    : meta.command;

  /* ── Voice ── */
  const say = useCallback(
    (lines: string[], onLine?: (i: number) => void) => {
      if (!flags.voice) return;
      void speak(lines, { rate, onLine, onEnd: () => setReading(null) });
    },
    [flags.voice, rate],
  );

  const alarmLines = useCallback(
    () =>
      flags.simple
        ? [simpleSentence]
        : [
            prepare
              ? t(`Bersiap! ${alert.title}.`, `Get ready! ${alert.title}.`)
              : t(`Bahaya! ${alert.title}.`, `Danger! ${alert.title}.`),
            command,
          ],
    [flags.simple, simpleSentence, prepare, alert.title, command],
  );

  const readSteps = useCallback(() => {
    if (flags.simple) say([`${t('Langkah', 'Step')} ${stepIdx + 1}. ${steps[stepIdx].simple}`]);
    else
      say(
        steps.map((s, i) => `${t('Langkah', 'Step')} ${i + 1}. ${s.text}`),
        (i) => setReading(i),
      );
  }, [flags.simple, say, stepIdx, steps]);

  // Speech & vibration need a prior tap on the page; until then, ask for one (see `unlock`).
  const [locked, setLocked] = useState(() => (flags.voice || flags.vibrate) && !hasUserActivation());
  const soundAlarm = useCallback(() => {
    if (!flags.voice) return;
    playAlarmTone();
    window.setTimeout(() => say(alarmLines()), 1300);
  }, [flags.voice, say, alarmLines]);
  const unlock = () => {
    if (!locked) return;
    setLocked(false);
    if (phase !== 'alarm') return;
    if (flags.vibrate) vibrate(ALARM_PATTERN);
    soundAlarm();
  };

  useEffect(() => {
    if (phase === 'alarm') {
      if (!locked) soundAlarm();
    } else if (phase === 'steps') readSteps();
    else if (phase === 'contact')
      say([
        companion
          ? t(`Tekan tombol untuk menghubungi ${who}.`, `Press a button to contact ${who}.`)
          : t('Tekan tombol untuk menelepon 112.', 'Press the button to call 112.'),
      ]);
    else if (phase === 'safe') say([t('Bagus. Kamu sudah aman. Tetap di tempat aman.', 'Well done. You are safe. Stay somewhere safe.')]);
    // Re-read only when the screen (or simple-mode step) changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, stepIdx]);

  /* ── Vibration: repeats until the user acknowledges ── */
  useEffect(() => {
    if (!flags.vibrate || phase !== 'alarm') return;
    vibrate(ALARM_PATTERN);
    const id = setInterval(() => vibrate(ALARM_PATTERN), 3400);
    return () => {
      clearInterval(id);
      stopVibration();
    };
  }, [flags.vibrate, phase]);

  useEffect(
    () => () => {
      stopSpeaking();
      stopVibration();
    },
    [],
  );

  // Keep keyboard / screen-reader focus on the main action of every screen.
  useEffect(() => {
    if (phase === 'alarm') return;
    const id = requestAnimationFrame(() =>
      document.querySelector<HTMLElement>('[data-emergency-primary]')?.focus(),
    );
    return () => cancelAnimationFrame(id);
  }, [phase, stepIdx]);

  const finish = () => {
    if (alert.drill) markDrill();
    else for (const k of [alert.key, ...(alert.alsoKeys ?? [])]) acknowledge(k);
    stopSpeaking();
    onClose();
  };

  /* ── Hand-offs ── */
  const message = async (kind: 'notify' | 'help' | 'safe') => {
    setBusy(kind);
    const fix = await freshFix(location);
    setBusy(null);
    const input: MessageInput = {
      hazard: alert.hazard,
      location: alert.location,
      link: mapsLink(fix.lat, fix.lon),
      precise: fix.precise,
      drill: !!alert.drill,
      needs,
      aids,
    };
    const text = kind === 'notify' ? notifyMessage(input) : kind === 'help' ? helpMessage(input) : safeMessage(input);
    openExternal(waHref(companion?.phone ?? null, text));
    toast.success(t('Pesan WhatsApp siap dikirim', 'WhatsApp message ready to send'), {
      description: fix.precise
        ? t('Berisi lokasi GPS Anda saat ini.', 'Includes your current GPS location.')
        : t('Berisi perkiraan lokasi (GPS tidak tersedia).', 'Includes an approximate location (GPS unavailable).'),
    });
  };
  const call = (num?: string) => openExternal(num ? telHref(num) : 'tel:112');
  const callCompanion = () => (companion ? call(companion.phone) : call());

  const toSteps = () => {
    stopVibration();
    setStepIdx(0);
    setPhase('steps');
  };
  const safe = async () => {
    markSafe();
    setPhase('safe');
    if (companion) await message('safe');
  };

  const theme = prepare
    ? 'bg-[radial-gradient(120%_85%_at_50%_0%,#E08A1E_0%,#B45309_52%,#6E2E0C_100%)]'
    : 'bg-[radial-gradient(120%_85%_at_50%_0%,#E3262E_0%,#A31319_52%,#5E0A0D_100%)]';
  // Solid band for the header of the steps / contact / safe screens (no gradient seam).
  const band = prepare ? 'bg-[#A84A0A]' : 'bg-[#B3141A]';

  return (
    <DialogPrimitive.Root open onOpenChange={(o) => !o && finish()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Content
          role="alertdialog"
          aria-live="assertive"
          onOpenAutoFocus={(e) => {
            // Put focus on the primary action so keyboard & screen-reader users can act immediately.
            e.preventDefault();
            requestAnimationFrame(() =>
              document.querySelector<HTMLElement>('[data-emergency-primary]')?.focus(),
            );
          }}
          onPointerDownCapture={unlock}
          onKeyDownCapture={unlock}
          className={cn(
            'fixed inset-0 z-[90] flex flex-col overflow-hidden focus:outline-none',
            phase === 'alarm' ? cn(theme, 'text-white') : 'bg-canvas text-ink',
          )}
        >
          {phase === 'alarm' && flags.flash && (
            <span aria-hidden className="pointer-events-none absolute inset-0 animate-alarm-flash bg-[#ff3b3b]" />
          )}

          {/* ── Top bar ── */}
          <div
            className={cn(
              'relative z-10 flex items-center gap-2 px-4 pb-2 pt-[calc(0.75rem+var(--safe-top))] sm:px-6',
              phase !== 'alarm' && cn(band, 'pb-3 text-white'),
            )}
          >
            {alert.drill && (
              <span className="rounded-full bg-white px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-brand-dark">
                {t('Latihan', 'Drill')}
              </span>
            )}
            <span className="min-w-0 truncate rounded-full bg-black/20 px-2.5 py-1 font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-white/90">
              {alert.source}
            </span>
            <div className="flex-1" />
            <DialogPrimitive.Close
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white/15 px-3.5 text-[13px] font-semibold text-white transition-colors hover:bg-white/25"
            >
              <X className="size-4" aria-hidden /> {t('Tutup', 'Close')}
            </DialogPrimitive.Close>
          </div>

          {phase !== 'alarm' && (
            <div className={cn(band, 'relative z-10 px-4 pb-5 text-white sm:px-6')}>
              <div className="mx-auto flex max-w-2xl items-center gap-3">
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white">
                  <meta.icon className="size-6" style={{ color: meta.tint }} aria-hidden />
                </span>
                <div className="min-w-0">
                  <DialogPrimitive.Title className="truncate text-[19px] font-extrabold leading-tight tracking-[-0.02em]">
                    {phase === 'steps'
                      ? t('Langkah keselamatan', 'Safety steps')
                      : phase === 'contact'
                        ? t('Hubungi pendamping', 'Contact your companion')
                        : t('Kamu sudah aman', 'You are safe')}
                  </DialogPrimitive.Title>
                  <DialogPrimitive.Description className="truncate text-[13px] text-white/80">
                    {alert.title} · {alert.location}
                  </DialogPrimitive.Description>
                </div>
              </div>
            </div>
          )}

          {phase === 'alarm' && locked && (
            <button
              type="button"
              onClick={unlock}
              className="relative z-10 mx-4 mt-1 flex animate-pulse items-center justify-center gap-2.5 rounded-2xl bg-white px-4 py-3.5 text-[15px] font-extrabold text-brand-dark shadow-lg sm:mx-auto sm:w-full sm:max-w-md"
            >
              {flags.voice ? <Volume2 className="size-5 shrink-0" aria-hidden /> : <Vibrate className="size-5 shrink-0" aria-hidden />}
              {flags.voice && flags.vibrate
                ? t('Ketuk layar untuk menyalakan suara & getar', 'Tap the screen to turn on sound & vibration')
                : flags.voice
                  ? t('Ketuk layar untuk mendengar peringatan', 'Tap the screen to hear the alert')
                  : t('Ketuk layar untuk menyalakan getar', 'Tap the screen to start vibration')}
            </button>
          )}

          <div className="relative z-10 flex-1 overflow-y-auto">
            {phase === 'alarm' && (
              <AlarmScreen
                headline={headline}
                alert={alert}
                simple={flags.simple}
                simpleSentence={simpleSentence}
                command={command}
                icon={<meta.icon className="size-[68px]" style={{ color: meta.tint }} strokeWidth={2.2} aria-hidden />}
                companion={companion}
                who={who}
                onCall={callCompanion}
              />
            )}

            {phase === 'steps' && (
              <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6">
                {flags.simple ? (
                  <SimpleStep
                    index={stepIdx}
                    total={steps.length}
                    icon={steps[stepIdx].icon}
                    text={steps[stepIdx].simple}
                    tint={meta.tint}
                  />
                ) : (
                  <ol className="space-y-3" aria-label={t('Langkah keselamatan', 'Safety steps')}>
                    {steps.map((s, i) => (
                      <li
                        key={s.text}
                        className={cn(
                          'flex items-center gap-4 rounded-2xl border bg-surface p-4 shadow-soft transition-all duration-300',
                          reading === i ? 'border-brand ring-4 ring-brand/15' : 'border-line',
                        )}
                        aria-current={reading === i ? 'step' : undefined}
                      >
                        <span
                          className="relative grid size-14 shrink-0 place-items-center rounded-2xl"
                          style={{ background: `color-mix(in oklab, ${meta.tint} 14%, var(--color-surface))` }}
                        >
                          <s.icon className="size-7" style={{ color: meta.tint }} aria-hidden />
                          <span className="absolute -left-1.5 -top-1.5 grid size-6 place-items-center rounded-full bg-inverse font-mono text-[11px] font-bold text-on-inverse">
                            {i + 1}
                          </span>
                        </span>
                        <span className="text-[17px] font-semibold leading-snug">{s.text}</span>
                      </li>
                    ))}
                  </ol>
                )}

                {(flags.physical || prepare) && !flags.simple && (
                  <section className="mt-6 rounded-2xl border border-line bg-surface p-5 shadow-soft">
                    <h3 className="text-[16px] font-bold">{t('Bawa barang ini', 'Bring these')}</h3>
                    <p className="mt-0.5 text-[13px] text-muted">
                      {t('Centang yang sudah siap.', 'Tick what is ready.')}
                    </p>
                    <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                      {bring.map((b) => {
                        const on = packed.includes(b);
                        return (
                          <li key={b}>
                            <button
                              type="button"
                              role="checkbox"
                              aria-checked={on}
                              onClick={() => setPacked(on ? packed.filter((x) => x !== b) : [...packed, b])}
                              className={cn(
                                'flex min-h-12 w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-[14.5px] font-medium transition-colors',
                                on
                                  ? 'border-risk-safe/40 bg-[var(--risk-safe-soft)] text-[var(--risk-safe-text)]'
                                  : 'border-line hover:border-line-strong',
                              )}
                            >
                              <span
                                className={cn(
                                  'grid size-6 shrink-0 place-items-center rounded-md border-2',
                                  on ? 'border-risk-safe bg-risk-safe text-white' : 'border-line-strong',
                                )}
                              >
                                {on && <Check className="size-4" strokeWidth={3} aria-hidden />}
                              </span>
                              {b}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                )}
              </div>
            )}

            {phase === 'contact' && (
              <div className="mx-auto max-w-2xl space-y-4 px-4 py-6 sm:px-6">
                {companion ? (
                  <button
                    type="button"
                    onClick={callCompanion}
                    className="flex w-full items-center gap-4 rounded-2xl border border-line bg-surface p-4 text-left shadow-soft transition-colors hover:border-line-strong"
                    aria-label={t(`Telepon ${companion.name}`, `Call ${companion.name}`)}
                  >
                    <CompanionAvatar companion={companion} size={flags.simple ? 88 : 64} className="ring-4 ring-brand-soft" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[19px] font-bold leading-tight">{companion.name}</span>
                      <span className="mt-0.5 block text-[14px] text-muted">
                        {companion.relation} · {formatPhone(companion.phone)}
                      </span>
                      {flags.simple && (
                        <span className="mt-1.5 block text-[14px] font-semibold text-brand">
                          {t('Ketuk foto untuk menelepon', 'Tap the photo to call')}
                        </span>
                      )}
                    </span>
                    <PhoneCall className="size-6 shrink-0 text-brand" aria-hidden />
                  </button>
                ) : (
                  <div className="flex items-center gap-4 rounded-2xl border border-dashed border-line-strong bg-surface p-4">
                    <Ara pose="radio" size={72} />
                    <div className="min-w-0 flex-1">
                      <p className="text-[15px] font-bold">{t('Belum ada kontak pendamping', 'No companion contact yet')}</p>
                      <p className="mt-0.5 text-[13px] text-muted">
                        {t('Anda tetap bisa membagikan pesan ke siapa pun atau menelepon 112.', 'You can still share a message with anyone or call 112.')}
                      </p>
                    </div>
                  </div>
                )}

                <div className="grid gap-3">
                  {!flags.simple && (
                    <BigAction
                      tone="whatsapp"
                      icon={busy === 'notify' ? <Loader2 className="animate-spin" /> : <MessageCircle />}
                      title={t('Kabari Pendamping', 'Message your companion')}
                      hint={t('Pesan WhatsApp berisi lokasi siap dikirim', 'A WhatsApp message with your location, ready to send')}
                      onClick={() => message('notify')}
                      disabled={!!busy}
                      primary
                    />
                  )}
                  {flags.physical && (
                    <BigAction
                      tone="danger"
                      icon={busy === 'help' ? <Loader2 className="animate-spin" /> : <LifeBuoy />}
                      title={t('Butuh Bantuan Evakuasi', 'I need evacuation help')}
                      hint={t('Kirim lokasi & alat bantu lewat WhatsApp', 'Send your location & mobility aids via WhatsApp')}
                      onClick={() => message('help')}
                      disabled={!!busy}
                      primary={flags.simple}
                    />
                  )}
                  {companion && (
                    <BigAction
                      tone="dark"
                      icon={<PhoneCall />}
                      title={t(`Telepon ${who}`, `Call ${who}`)}
                      hint={formatPhone(companion.phone)}
                      onClick={callCompanion}
                    />
                  )}
                  <BigAction
                    tone="safe"
                    icon={busy === 'safe' ? <Loader2 className="animate-spin" /> : <ShieldCheck />}
                    title={t('Saya Sudah Aman', 'I am safe')}
                    hint={
                      companion
                        ? t('Kabar aman siap dikirim ke pendamping', 'A safe message, ready to send to your companion')
                        : t('Catat bahwa Anda sudah aman', 'Record that you are safe')
                    }
                    onClick={safe}
                    disabled={!!busy}
                    primary={flags.simple && !flags.physical}
                  />
                  {flags.simple && (
                    <BigAction
                      tone="danger"
                      icon={<LifeBuoy />}
                      title={t('Saya Butuh Bantuan', 'I need help')}
                      hint={t('Kirim lokasi ke pendamping', 'Send your location to your companion')}
                      onClick={() => message('help')}
                      disabled={!!busy}
                    />
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface p-4 ring-1 ring-line">
                  <p className="text-[13.5px] text-muted">
                    {t('Keadaan darurat? Panggilan gratis 24 jam.', 'Emergency? Free calls, 24 hours.')}
                  </p>
                  <button
                    type="button"
                    onClick={() => call()}
                    className="inline-flex h-11 items-center gap-2 rounded-full bg-risk-critical px-5 text-[15px] font-bold text-white"
                  >
                    <PhoneCall className="size-4" aria-hidden /> 112
                  </button>
                </div>

                {!companion && (
                  <button
                    type="button"
                    onClick={() => {
                      finish();
                      navigate('/app/access#pendamping');
                    }}
                    className="inline-flex items-center gap-2 text-[14px] font-semibold text-brand underline-offset-4 hover:underline"
                  >
                    <UserPlus className="size-4" aria-hidden /> {t('Tambah kontak pendamping', 'Add a companion contact')}
                  </button>
                )}
              </div>
            )}

            {phase === 'safe' && (
              <div className="mx-auto flex max-w-md flex-col items-center px-6 py-10 text-center">
                <Ara pose="success" size={200} className="animate-fade-up" />
                <p className="mt-4 text-[30px] font-extrabold leading-tight tracking-[-0.03em]">
                  {t('Terima kasih. Kamu sudah aman.', 'Thank you. You are safe.')}
                </p>
                <p className="mt-2 text-[15px] text-muted">
                  {companion
                    ? t(
                        `Pesan kabar aman untuk ${companion.name} sudah disiapkan di WhatsApp. Tetap di tempat aman dan ikuti arahan petugas.`,
                        `A safe message for ${companion.name} is ready in WhatsApp. Stay somewhere safe and follow officers' instructions.`,
                      )
                    : t('Tetap di tempat aman dan ikuti arahan petugas.', "Stay somewhere safe and follow officers' instructions.")}
                </p>
                {companion && (
                  <button
                    type="button"
                    onClick={() => message('safe')}
                    className="mt-5 inline-flex items-center gap-2 text-[14px] font-semibold text-[#1a8f4c] underline-offset-4 hover:underline"
                  >
                    <MessageCircle className="size-4" aria-hidden /> {t('Kirim lagi', 'Send again')}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* ── Bottom action bar (thumb zone) ── */}
          <div
            className={cn(
              'relative z-10 px-4 pb-[calc(1rem+var(--safe-bottom))] pt-3 sm:px-6',
              phase !== 'alarm' && 'border-t border-line bg-surface/95 backdrop-blur',
            )}
          >
            <div className="mx-auto flex max-w-2xl flex-col gap-2.5">
              {phase === 'alarm' && (
                <>
                  <button
                    type="button"
                    data-emergency-primary
                    onClick={toSteps}
                    className={cn(
                      'h-16 w-full rounded-2xl bg-white text-[20px] font-extrabold tracking-[-0.01em] shadow-[0_10px_30px_rgb(0_0_0/0.25)] transition-transform active:scale-[0.99] [@media(max-height:760px)]:h-14',
                      prepare ? 'text-[#8A3A06]' : 'text-[#A31319]',
                    )}
                  >
                    {t('Saya Mengerti', 'I understand')}
                  </button>
                  <div className="flex gap-2.5">
                    {flags.voice && (
                      <GhostOnRed onClick={() => say(alarmLines())} icon={<Repeat className="size-5" />}>
                        {t('Ulangi', 'Repeat')}
                      </GhostOnRed>
                    )}
                    <GhostOnRed onClick={callCompanion} icon={<PhoneCall className="size-5" />}>
                      {companion ? t(`Telepon ${who}`, `Call ${who}`) : t('Telepon 112', 'Call 112')}
                    </GhostOnRed>
                  </div>
                </>
              )}

              {phase === 'steps' && (
                <div className="flex gap-2.5">
                  {flags.voice && (
                    <button
                      type="button"
                      onClick={readSteps}
                      className="inline-flex h-14 shrink-0 items-center gap-2 rounded-2xl border border-line-strong bg-surface px-5 text-[16px] font-bold"
                    >
                      <Repeat className="size-5" aria-hidden /> {t('Ulangi', 'Repeat')}
                    </button>
                  )}
                  {flags.simple ? (
                    <button
                      type="button"
                      data-emergency-primary
                      onClick={() => (stepIdx < steps.length - 1 ? setStepIdx(stepIdx + 1) : setPhase('contact'))}
                      className="inline-flex h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-risk-safe text-[19px] font-extrabold text-white"
                    >
                      <Check className="size-6" strokeWidth={3} aria-hidden /> {t('Sudah', 'Done')}
                    </button>
                  ) : (
                    <button
                      type="button"
                      data-emergency-primary
                      onClick={() => setPhase('contact')}
                      className="inline-flex h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-brand text-[17px] font-bold text-white"
                    >
                      {t('Lanjut: hubungi pendamping', 'Next: contact companion')} <ArrowRight className="size-5" aria-hidden />
                    </button>
                  )}
                </div>
              )}

              {phase === 'contact' && (
                <button
                  type="button"
                  onClick={() => setPhase('steps')}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl text-[15px] font-semibold text-muted hover:text-ink"
                >
                  <ArrowLeft className="size-4" aria-hidden /> {t('Lihat langkah lagi', 'See the steps again')}
                </button>
              )}

              {phase === 'safe' && (
                <button
                  type="button"
                  data-emergency-primary
                  onClick={finish}
                  className="h-14 w-full rounded-2xl bg-inverse text-[17px] font-bold text-on-inverse"
                >
                  {t('Selesai', 'Done')}
                </button>
              )}

              <p className={cn('text-center text-[11.5px]', phase === 'alarm' ? 'text-white/70' : 'text-muted')}>
                {alert.official
                  ? t('Peringatan resmi. Ikuti arahan petugas & BPBD.', 'Official warning. Follow officers & BPBD.')
                  : t(
                      'Sinyal indikatif SiagaAI, bukan peringatan resmi. Ikuti arahan BMKG, BPBD & petugas.',
                      'SiagaAI indicative signal, not an official warning. Follow BMKG, BPBD & officers.',
                    )}
              </p>
            </div>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

function AlarmScreen({
  headline,
  alert,
  simple,
  simpleSentence,
  command,
  icon,
  companion,
  who,
  onCall,
}: {
  headline: string;
  alert: EmergencyAlert;
  simple: boolean;
  simpleSentence: string;
  command: string;
  icon: ReactNode;
  companion: Companion | null;
  who: string;
  onCall: () => void;
}) {
  const short = useMediaQuery('(max-height: 760px)');
  return (
    <div className="mx-auto flex min-h-full max-w-2xl flex-col items-center justify-center px-6 py-6 text-center [@media(max-height:760px)]:py-3">
      <div className="relative grid place-items-center">
        <span className="absolute size-40 animate-pulse-ring rounded-full bg-white/25 [@media(max-height:760px)]:size-28" aria-hidden />
        <span className="absolute size-40 animate-pulse-ring rounded-full bg-white/20 [animation-delay:1.2s] [@media(max-height:760px)]:size-28" aria-hidden />
        <span className="relative grid size-36 place-items-center rounded-full bg-white shadow-[0_20px_60px_rgb(0_0_0/0.3)] sm:size-40 [@media(max-height:760px)]:!size-28 [@media(max-height:760px)]:[&_svg]:!size-14">
          {icon}
        </span>
      </div>
      <DialogPrimitive.Title className="mt-8 text-[58px] font-black uppercase leading-none tracking-[-0.03em] sm:text-[76px] [@media(max-height:760px)]:mt-5 [@media(max-height:760px)]:!text-[52px]">
        {headline}
      </DialogPrimitive.Title>

      {simple ? (
        <>
          <DialogPrimitive.Description className="mt-4 text-balance text-[30px] font-extrabold leading-tight sm:text-[36px] [@media(max-height:760px)]:mt-2 [@media(max-height:760px)]:!text-[28px]">
            {simpleSentence}
          </DialogPrimitive.Description>
          {companion && (
            <button
              type="button"
              onClick={onCall}
              className="mt-6 flex flex-col items-center gap-2 rounded-3xl p-2 transition-transform active:scale-95 [@media(max-height:760px)]:mt-2"
              aria-label={t(`Telepon ${companion.name}`, `Call ${companion.name}`)}
            >
              <span className="relative">
                <CompanionAvatar companion={companion} size={short ? 84 : 116} className="ring-[6px] ring-white" />
                <span className="absolute -bottom-1 -right-1 grid size-11 place-items-center rounded-full bg-[#1FA855] ring-4 ring-white">
                  <PhoneCall className="size-5 text-white" aria-hidden />
                </span>
              </span>
              <span className="text-[16px] font-bold">{t(`Ketuk foto untuk menelepon ${who}`, `Tap the photo to call ${who}`)}</span>
            </button>
          )}
        </>
      ) : (
        <>
          <DialogPrimitive.Description className="mt-4 text-balance text-[22px] font-bold leading-snug sm:text-[26px]">
            {alert.title}
          </DialogPrimitive.Description>
          <p className="mt-1 font-mono text-[12px] uppercase tracking-[0.08em] text-white/75">{alert.location}</p>
          <p className="mt-6 rounded-2xl bg-white/15 px-5 py-3.5 text-balance text-[18px] font-semibold leading-snug ring-1 ring-inset ring-white/25 [@media(max-height:760px)]:mt-4 [@media(max-height:760px)]:py-2.5">
            {command}
          </p>
        </>
      )}
    </div>
  );
}

function SimpleStep({
  index,
  total,
  icon: Icon,
  text,
  tint,
}: {
  index: number;
  total: number;
  icon: LucideIcon;
  text: string;
  tint: string;
}) {
  return (
    <div key={index} className="flex animate-fade-up flex-col items-center py-4 text-center" aria-live="polite">
      <p className="font-mono text-[13px] font-semibold uppercase tracking-[0.1em] text-muted">
        {t(`Langkah ${index + 1} dari ${total}`, `Step ${index + 1} of ${total}`)}
      </p>
      <div className="mt-3 flex gap-1.5" aria-hidden>
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={cn('h-2 rounded-full transition-all', i === index ? 'w-8 bg-brand' : i < index ? 'w-2 bg-risk-safe' : 'w-2 bg-neutral-200')}
          />
        ))}
      </div>
      <span
        className="mt-8 grid size-44 place-items-center rounded-[40px]"
        style={{ background: `color-mix(in oklab, ${tint} 14%, var(--color-surface))` }}
      >
        <Icon className="size-24" style={{ color: tint }} aria-hidden />
      </span>
      <p className="mt-8 text-balance text-[34px] font-extrabold leading-tight tracking-[-0.02em]">{text}</p>
    </div>
  );
}

function GhostOnRed({ children, icon, onClick }: { children: ReactNode; icon: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-14 min-w-0 flex-1 items-center justify-center gap-2 rounded-2xl bg-white/15 px-4 text-[16px] font-bold text-white ring-1 ring-inset ring-white/30 transition-colors hover:bg-white/25"
    >
      {icon}
      <span className="truncate">{children}</span>
    </button>
  );
}

function BigAction({
  tone,
  icon,
  title,
  hint,
  onClick,
  disabled,
  primary,
}: {
  tone: 'whatsapp' | 'danger' | 'dark' | 'safe';
  icon: ReactNode;
  title: string;
  hint?: string;
  onClick: () => void;
  disabled?: boolean;
  primary?: boolean;
}) {
  const cls = {
    whatsapp: 'bg-[#1FA855] text-white hover:bg-[#1a9049]',
    danger: 'bg-brand text-white hover:bg-brand-dark',
    dark: 'bg-inverse text-on-inverse hover:bg-inverse-hover',
    safe: 'bg-surface text-[var(--risk-safe-text)] ring-2 ring-inset ring-risk-safe/50 hover:bg-[var(--risk-safe-soft)]',
  }[tone];
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      data-emergency-primary={primary || undefined}
      className={cn(
        'flex min-h-[72px] w-full items-center gap-4 rounded-2xl px-5 py-3.5 text-left shadow-soft transition-colors disabled:opacity-60 [&_svg]:size-7 [&_svg]:shrink-0',
        cls,
      )}
    >
      {icon}
      <span className="min-w-0 flex-1">
        <span className="block text-[18px] font-extrabold leading-tight">{title}</span>
        {hint && <span className="mt-0.5 block text-[13px] font-medium opacity-85">{hint}</span>}
      </span>
      <ArrowRight className="!size-5 opacity-70" aria-hidden />
    </button>
  );
}
