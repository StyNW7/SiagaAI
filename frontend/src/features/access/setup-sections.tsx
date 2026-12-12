import {
  Activity,
  BellRing,
  Camera,
  Check,
  CloudLightning,
  Contrast,
  Flame,
  Gauge,
  LocateFixed,
  MessageCircle,
  Pencil,
  PhoneCall,
  Play,
  Siren,
  Sparkles,
  Trash2,
  Type,
  Vibrate,
  Volume2,
  Waves,
  Wind,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/primitives';
import { Switch } from '@/components/ui/overlays';
import { Chip } from '@/features/location/location-picker';
import { useGeolocation } from '@/hooks/use-geolocation';
import { useActiveLocation } from '@/hooks/use-siaga-data';
import { timeAgo } from '@/lib/format';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useSettings } from '@/stores';
import { CompanionAvatar } from './components';
import {
  ALARM_PATTERN,
  canLocate,
  canNotify,
  canSpeak,
  canVibrate,
  compressPhoto,
  formatPhone,
  isValidPhone,
  openExternal,
  speak,
  telHref,
  vibrate,
  waHref,
} from './device';
import { EMERGENCY, type EmergencyHazard } from './emergency-content';
import { useEmergencyStore } from './emergency-store';
import { AIDS, NEED_BY, NEEDS, RELATIONS } from './meta';
import { PREF_LABELS, useAccessFlags, useAccessStore, type AccessNeed, type AccessPrefs, type Companion } from './store';

/* ── 1 · Needs ──────────────────────────────────────────────────────────── */

export function NeedPicker({ compact }: { compact?: boolean }) {
  const needs = useAccessStore((s) => s.needs);
  const toggleNeed = useAccessStore((s) => s.toggleNeed);
  const textScale = useSettings((st) => st.textScale);
  const setTextScale = useSettings((st) => st.setTextScale);
  const showAlert = useEmergencyStore((st) => st.show);
  const location = useActiveLocation();
  /** Toggle + tell the user (in text, and aloud when voice is on) exactly what changed. */
  const toggle = (n: AccessNeed) => {
    const before = useAccessStore.getState().prefs;
    const turningOn = !needs.includes(n);
    toggleNeed(n);
    const meta = NEED_BY[n];
    if (!turningOn) {
      toast(t(`Mode ${meta.short} dimatikan`, `${meta.short} mode turned off`), {
        description: t('Pengaturan suara, getar & tampilan tetap bisa diubah di bawah.', 'Voice, vibration & display settings can still be changed below.'),
      });
      return;
    }
    const after = useAccessStore.getState().prefs;
    const labels = PREF_LABELS();
    const on = (Object.keys(labels) as (keyof typeof labels)[]).filter((k) => after[k] && !before[k]).map((k) => labels[k]);
    // Low vision: larger text by default (can be changed below).
    if (n === 'blind' && textScale < 1.125) {
      setTextScale(1.125);
      on.push(t('Teks lebih besar', 'Larger text'));
    }
    toast.success(t(`Mode ${meta.short} aktif`, `${meta.short} mode on`), {
      description: on.length
        ? `${t('Dinyalakan', 'Turned on')}: ${on.join(', ')}.`
        : t('Peringatan akan disesuaikan dengan kebutuhanmu.', 'Alerts will be adapted to your needs.'),
      duration: 7000,
      action: {
        label: t('Coba latihan', 'Try a drill'),
        onClick: () =>
          showAlert({
            key: `drill-flood-${Date.now()}`,
            hazard: 'flood',
            severity: 'danger',
            title: t(`Ada peringatan ${EMERGENCY.flood.noun} di sekitar Anda`, `${EMERGENCY.flood.noun} warning near you`),
            location: location.name,
            source: t('Bukan keadaan darurat', 'Not an emergency'),
            official: false,
            drill: true,
          }),
      },
    });
    // This tap counts as user activation, so the confirmation can be spoken right away.
    if (after.voice && canSpeak())
      void speak(
        t(
          `Mode ${meta.short} aktif. Bila ada bahaya, SiagaAI akan membacakan peringatan dan langkah keselamatan.`,
          `${meta.short} mode is on. If there is danger, SiagaAI will read out the alert and the safety steps.`,
        ),
        { rate: after.voiceRate },
      );
    if (after.vibration) vibrate(200);
  };
  return (
    <div
      role="group"
      aria-label={t('Pilih kebutuhan (boleh lebih dari satu)', 'Choose your needs (you can pick more than one)')}
      className={cn('grid gap-3', compact ? 'grid-cols-2' : 'sm:grid-cols-2')}
    >
      {NEEDS.map((n) => {
        const on = needs.includes(n.value);
        return (
          <button
            key={n.value}
            type="button"
            role="checkbox"
            aria-checked={on}
            onClick={() => toggle(n.value)}
            className={cn(
              'group relative flex flex-col rounded-2xl border bg-surface text-left transition-all duration-200',
              compact ? 'p-3.5' : 'p-5',
              on ? 'border-transparent shadow-lift' : 'border-line hover:border-line-strong hover:shadow-soft',
            )}
            style={on ? { boxShadow: `0 0 0 2px ${n.color}, var(--shadow-lift)` } : undefined}
          >
            <span className="flex items-start justify-between gap-3">
              <span
                className={cn('grid shrink-0 place-items-center rounded-xl transition-colors', compact ? 'size-10' : 'size-12')}
                style={{ background: on ? n.color : n.soft, color: on ? '#fff' : n.color }}
              >
                <n.icon className={compact ? 'size-5' : 'size-6'} aria-hidden />
              </span>
              <span
                className={cn(
                  'grid size-6 place-items-center rounded-full border-2 transition-all',
                  on ? 'border-transparent text-white' : 'border-line-strong text-transparent',
                )}
                style={on ? { background: n.color } : undefined}
                aria-hidden
              >
                <Check className="size-3.5" strokeWidth={3} />
              </span>
            </span>
            <span className={cn('mt-3 block font-bold leading-tight text-ink', compact ? 'text-[14px]' : 'text-[16px]')}>
              {compact ? n.short : n.label}
            </span>
            <span className={cn('mt-1 block leading-snug text-muted', compact ? 'text-[12px]' : 'text-[13px]')}>
              {n.description}
            </span>
            {!compact && on && (
              <ul className="mt-4 space-y-1.5 border-t border-line pt-3.5 animate-fade-up">
                {n.gets.map((g) => (
                  <li key={g} className="flex gap-2 text-[12.5px] leading-snug text-neutral-700">
                    <Check className="mt-0.5 size-3.5 shrink-0" style={{ color: n.color }} strokeWidth={3} aria-hidden />
                    {g}
                  </li>
                ))}
              </ul>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function AidPicker() {
  const aids = useAccessStore((s) => s.aids);
  const toggle = useAccessStore((s) => s.toggleAid);
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={t('Alat bantu', 'Mobility aids')}>
      {AIDS.map((a) => (
        <Chip key={a.value} active={aids.includes(a.value)} onClick={() => toggle(a.value)}>
          {aids.includes(a.value) && <Check className="size-3.5" strokeWidth={3} />}
          {a.label}
        </Chip>
      ))}
    </div>
  );
}

/* ── 2 · Companion ──────────────────────────────────────────────────────── */

export function CompanionForm({ onSaved, compact }: { onSaved?: () => void; compact?: boolean }) {
  const companion = useAccessStore((s) => s.companion);
  const setCompanion = useAccessStore((s) => s.setCompanion);
  const [editing, setEditing] = useState(!companion);
  const [draft, setDraft] = useState<Companion>(
    companion ?? { name: '', relation: '', phone: '', photo: undefined, agreed: false },
  );
  const [touched, setTouched] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  const phoneOk = isValidPhone(draft.phone);
  const valid = draft.name.trim().length > 0 && phoneOk && draft.agreed;

  const pick = async (f?: File) => {
    if (!f) return;
    try {
      const photo = await compressPhoto(f);
      setDraft((d) => ({ ...d, photo }));
    } catch {
      toast.error(t('Foto tidak dapat dibaca', 'Could not read that photo'));
    }
  };
  const save = () => {
    setTouched(true);
    if (!valid) return;
    setCompanion({ ...draft, name: draft.name.trim(), relation: draft.relation.trim() || draft.name.trim() });
    setEditing(false);
    toast.success(t('Kontak pendamping disimpan di perangkat ini', 'Companion contact saved on this device'));
    onSaved?.();
  };

  if (companion && !editing)
    return (
      <div className="rounded-2xl border border-line bg-raised p-4 sm:p-5">
        <div className="flex items-center gap-4">
          <CompanionAvatar companion={companion} size={64} className="ring-4 ring-surface" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[17px] font-bold leading-tight">{companion.name}</p>
            <p className="mt-0.5 text-[13.5px] text-muted">
              {companion.relation} · <span className="font-mono">{formatPhone(companion.phone)}</span>
            </p>
            <p className="mt-1.5 inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--risk-safe-text)]">
              <Check className="size-3.5" strokeWidth={3} aria-hidden /> {t('Sudah setuju dihubungi', 'Agreed to be contacted')}
            </p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={() => openExternal(telHref(companion.phone))}>
            <PhoneCall /> {t('Tes telepon', 'Test call')}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              openExternal(
                waHref(
                  companion.phone,
                  t(
                    `[TES SiagaAI] Halo ${companion.name}, saya menambahkan Anda sebagai pendamping di Mode Disabilitas SiagaAI. Bila ada bahaya, saya akan mengirim lokasi lewat pesan ini. Terima kasih 🙏`,
                    `[SiagaAI TEST] Hi ${companion.name}, I've added you as my companion in SiagaAI Accessibility Mode. If there is danger, I'll send my location through a message like this. Thank you 🙏`,
                  ),
                ),
              )
            }
          >
            <MessageCircle className="text-[#1FA855]" /> {t('Tes WhatsApp', 'Test WhatsApp')}
          </Button>
          <div className="flex-1" />
          <Button size="sm" variant="ghost" onClick={() => setEditing(true)}>
            <Pencil /> {t('Ubah', 'Edit')}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setCompanion(null);
              setDraft({ name: '', relation: '', phone: '', agreed: false });
              setEditing(true);
            }}
            aria-label={t('Hapus pendamping', 'Remove companion')}
          >
            <Trash2 />
          </Button>
        </div>
      </div>
    );

  return (
    <div className="space-y-4">
      <div className={cn('flex gap-4', compact ? 'items-center' : 'items-start')}>
        <button
          type="button"
          onClick={() => file.current?.click()}
          className="group relative shrink-0 rounded-full focus-visible:outline-offset-4"
          aria-label={t('Tambah foto pendamping (opsional)', 'Add companion photo (optional)')}
        >
          {draft.photo ? (
            <CompanionAvatar companion={draft} size={compact ? 64 : 80} />
          ) : (
            <span
              className={cn(
                'grid place-items-center rounded-full border-2 border-dashed border-line-strong bg-raised text-muted transition-colors group-hover:border-brand group-hover:text-brand',
                compact ? 'size-16' : 'size-20',
              )}
            >
              <Camera className="size-6" aria-hidden />
            </span>
          )}
          <span className="absolute -bottom-0.5 -right-0.5 grid size-7 place-items-center rounded-full bg-inverse text-on-inverse ring-2 ring-surface">
            <Camera className="size-3.5" aria-hidden />
          </span>
        </button>
        <input
          ref={file}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => void pick(e.target.files?.[0])}
        />
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-[14px] font-semibold">{t('Foto pendamping', 'Companion photo')}</p>
          <p className="text-[12.5px] leading-snug text-muted">
            {t(
              'Opsional — membantu pengguna disabilitas intelektual mengenali siapa yang harus ditelepon. Foto dikompres & disimpan di perangkat.',
              'Optional — helps users with an intellectual disability recognise who to call. The photo is compressed & stored on the device.',
            )}
          </p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="comp-name">{t('Nama pendamping', 'Companion name')}</Label>
          <Input
            id="comp-name"
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            placeholder={t('mis. Siti Rahma', 'e.g. Siti Rahma')}
            autoComplete="off"
            aria-invalid={touched && !draft.name.trim()}
          />
        </div>
        <div>
          <Label htmlFor="comp-phone">{t('Nomor HP / WhatsApp', 'Phone / WhatsApp')}</Label>
          <Input
            id="comp-phone"
            type="tel"
            inputMode="tel"
            value={draft.phone}
            onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
            placeholder="0812-3456-7890"
            autoComplete="off"
            aria-invalid={touched && !phoneOk}
            aria-describedby="comp-phone-hint"
          />
          <p
            id="comp-phone-hint"
            className={cn('mt-1 text-[11.5px]', touched && !phoneOk ? 'font-medium text-risk-critical' : 'text-subtle')}
          >
            {touched && !phoneOk
              ? t('Nomor belum valid (9–15 digit).', 'Number is not valid yet (9–15 digits).')
              : t('Format Indonesia otomatis (08… → +62…).', 'Indonesian format handled automatically (08… → +62…).')}
          </p>
        </div>
      </div>

      <div>
        <Label htmlFor="comp-rel">{t('Dipanggil sebagai', 'You call them')}</Label>
        <div className="mb-2 flex flex-wrap gap-1.5">
          {RELATIONS().map((r) => (
            <Chip key={r} active={draft.relation === r} onClick={() => setDraft({ ...draft, relation: r })}>
              {r}
            </Chip>
          ))}
        </div>
        <Input
          id="comp-rel"
          value={draft.relation}
          onChange={(e) => setDraft({ ...draft, relation: e.target.value })}
          placeholder={t('mis. Ibu, Kak Rina, Pak RT', 'e.g. Mum, Aunt Rina, neighbour')}
          className="h-11"
        />
        <p className="mt-1 text-[11.5px] text-subtle">
          {t('Dipakai di kalimat sederhana: “Ada banjir. Telepon Ibu.”', 'Used in simple sentences: “There is a flood. Call Mum.”')}
        </p>
      </div>

      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-raised p-3.5">
        <input
          type="checkbox"
          checked={draft.agreed}
          onChange={(e) => setDraft({ ...draft, agreed: e.target.checked })}
          className="mt-0.5 size-5 shrink-0 accent-[var(--color-brand)]"
        />
        <span className="text-[13px] leading-snug">
          <b className="font-semibold">{t('Pendamping sudah setuju dihubungi.', 'My companion has agreed to be contacted.')}</b>{' '}
          <span className="text-muted">
            {t(
              'Data ini hanya disimpan di perangkat ini dan tidak dikirim ke server SiagaAI.',
              'This is stored only on this device and is never sent to SiagaAI servers.',
            )}
          </span>
        </span>
      </label>
      {touched && !draft.agreed && (
        <p role="alert" className="-mt-2 text-[12px] font-medium text-risk-critical">
          {t('Mohon pastikan pendamping sudah setuju.', 'Please make sure your companion has agreed.')}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <Button onClick={save}>
          <Check /> {t('Simpan pendamping', 'Save companion')}
        </Button>
        {companion && (
          <Button
            variant="ghost"
            onClick={() => {
              setDraft(companion);
              setEditing(false);
            }}
          >
            {t('Batal', 'Cancel')}
          </Button>
        )}
      </div>
    </div>
  );
}

/* ── 3 · Alert preferences ──────────────────────────────────────────────── */

function PrefRow({
  icon: Icon,
  title,
  text,
  checked,
  onChange,
  unsupported,
  action,
  tint = 'var(--color-brand)',
}: {
  icon: LucideIcon;
  title: string;
  text: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  unsupported?: boolean;
  action?: ReactNode;
  tint?: string;
}) {
  const id = `pref-${title.replace(/\W+/g, '-').toLowerCase()}`;
  return (
    <div className="flex items-start gap-3.5 py-4">
      <span
        className="grid size-10 shrink-0 place-items-center rounded-xl"
        style={{ background: `color-mix(in oklab, ${tint} 12%, var(--color-surface))`, color: tint }}
      >
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <label htmlFor={id} className="flex flex-wrap items-center gap-2 text-[14.5px] font-semibold text-ink">
          {title}
          {unsupported && (
            <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[10.5px] font-semibold text-muted ring-1 ring-inset ring-line">
              {t('Tidak didukung perangkat ini', 'Not supported on this device')}
            </span>
          )}
        </label>
        <p className="mt-0.5 text-[12.5px] leading-snug text-muted">{text}</p>
        {action && <div className="mt-2.5">{action}</div>}
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} className="mt-1" />
    </div>
  );
}

export function PrefsPanel() {
  const prefs = useAccessStore((s) => s.prefs);
  const setPref = useAccessStore((s) => s.setPref);
  const textScale = useSettings((s) => s.textScale);
  const setTextScale = useSettings((s) => s.setTextScale);
  const set =
    <K extends keyof AccessPrefs>(k: K) =>
    (v: AccessPrefs[K]) =>
      setPref(k, v);

  const testVoice = () =>
    speak(
      t(
        'Halo, ini suara SiagaAI. Bila ada bahaya di sekitar Anda, saya akan membacakan peringatan dan langkah keselamatan.',
        'Hello, this is the SiagaAI voice. If there is danger near you, I will read out the alert and the safety steps.',
      ),
      { rate: prefs.voiceRate },
    );

  return (
    <div className="divide-y divide-line">
      <PrefRow
        icon={Vibrate}
        tint="#3478C6"
        title={t('Getar berulang', 'Repeating vibration')}
        text={t('HP bergetar terus sampai Anda menekan “Saya Mengerti”.', 'The phone keeps vibrating until you tap “I understand”.')}
        checked={prefs.vibration}
        onChange={set('vibration')}
        unsupported={!canVibrate()}
        action={
          canVibrate() && (
            <Button size="sm" variant="secondary" onClick={() => vibrate(ALARM_PATTERN)}>
              <Zap /> {t('Tes getar', 'Test vibration')}
            </Button>
          )
        }
      />
      <PrefRow
        icon={Siren}
        tint="#D71920"
        title={t('Layar merah berkedip pelan', 'Slow red screen pulse')}
        text={t('Penanda visual tambahan — kedipan lambat, aman untuk fotosensitif.', 'An extra visual cue — a slow pulse, safe for photosensitivity.')}
        checked={prefs.flash}
        onChange={set('flash')}
      />
      <PrefRow
        icon={Volume2}
        tint="#6F63B5"
        title={t('Bacakan peringatan dengan suara', 'Read alerts aloud')}
        text={t('Peringatan & langkah evakuasi dibacakan satu per satu, dengan tombol Ulangi.', 'Alerts & evacuation steps are read one by one, with a Repeat button.')}
        checked={prefs.voice}
        onChange={(v) => {
          setPref('voice', v);
          // The first utterance must come from a tap on some browsers — this "unlocks" speech.
          if (v) void testVoice();
        }}
        unsupported={!canSpeak()}
        action={
          canSpeak() && (
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" variant="secondary" onClick={() => void testVoice()}>
                <Play /> {t('Tes suara', 'Test voice')}
              </Button>
              <span className="mx-1 h-5 w-px bg-line" aria-hidden />
              {(
                [
                  [0.8, t('Lambat', 'Slow')],
                  [0.95, t('Normal', 'Normal')],
                  [1.15, t('Cepat', 'Fast')],
                ] as const
              ).map(([v, l]) => (
                <Chip key={v} active={prefs.voiceRate === v} onClick={() => setPref('voiceRate', v)}>
                  {l}
                </Chip>
              ))}
            </div>
          )
        }
      />
      <PrefRow
        icon={Sparkles}
        tint="#D9822B"
        title={t('Bahasa sederhana, satu langkah per layar', 'Simple language, one step per screen')}
        text={t('Kalimat pendek, gambar besar, tombol “Sudah” untuk lanjut.', 'Short sentences, big pictures, a “Done” button to continue.')}
        checked={prefs.simple}
        onChange={set('simple')}
      />
      <PrefRow
        icon={Gauge}
        tint="#208A61"
        title={t('Peringatan lebih awal (Bersiap)', 'Earlier alerts (Get ready)')}
        text={t(
          'Muncul sejak risiko Sedang (41+), memberi waktu lebih untuk bersiap & meminta bantuan.',
          'Shows from Moderate risk (41+), giving more time to prepare & ask for help.',
        )}
        checked={prefs.earlyWarning}
        onChange={set('earlyWarning')}
      />
      <PrefRow
        icon={Contrast}
        tint="var(--color-ink)"
        title={t('Kontras tinggi', 'High contrast')}
        text={t('Teks & garis lebih tegas di seluruh aplikasi.', 'Bolder text & borders across the app.')}
        checked={prefs.highContrast}
        onChange={set('highContrast')}
      />
      <PrefRow
        icon={Activity}
        tint="#73717E"
        title={t('Kurangi animasi', 'Reduce motion')}
        text={t('Hentikan gerakan yang tidak perlu.', 'Stop non-essential movement.')}
        checked={prefs.reduceMotion}
        onChange={set('reduceMotion')}
      />
      <div className="flex items-start gap-3.5 py-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-neutral-100 text-ink">
          <Type className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[14.5px] font-semibold">{t('Ukuran teks', 'Text size')}</p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {(
              [
                [1, t('Normal', 'Normal')],
                [1.125, t('Besar', 'Large')],
                [1.25, t('Sangat besar', 'Extra large')],
              ] as const
            ).map(([v, l]) => (
              <Chip key={v} active={textScale === v} onClick={() => setTextScale(v)}>
                {l}
              </Chip>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── 4 · Device permissions ─────────────────────────────────────────────── */

type PermState = 'granted' | 'denied' | 'prompt' | 'unsupported';

function usePermission(name: 'geolocation' | 'notifications'): [PermState, () => void] {
  const [state, setState] = useState<PermState>('prompt');
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let cancelled = false;
    if (name === 'notifications' && !canNotify()) return setState('unsupported');
    if (name === 'geolocation' && !canLocate()) return setState('unsupported');
    if (name === 'notifications') setState(Notification.permission === 'default' ? 'prompt' : Notification.permission);
    navigator.permissions
      ?.query({ name } as PermissionDescriptor)
      .then((p) => {
        if (cancelled) return;
        setState(p.state as PermState);
        p.onchange = () => setState(p.state as PermState);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [name, tick]);
  return [state, () => setTick((n) => n + 1)];
}

export function PermissionsPanel() {
  const [geo, refreshGeo] = usePermission('geolocation');
  const [notif, refreshNotif] = usePermission('notifications');
  const setNotifications = useSettings((s) => s.setNotifications);
  const { locate, busy } = useGeolocation();

  const rows: { icon: LucideIcon; title: string; text: string; state: PermState; action?: ReactNode }[] = [
    {
      icon: LocateFixed,
      title: t('Lokasi', 'Location'),
      text: t('Untuk memantau bahaya & menyertakan lokasi di pesan ke pendamping.', 'To monitor hazards & include your location in messages to your companion.'),
      state: geo,
      action: (
        <Button
          size="sm"
          variant="secondary"
          disabled={busy}
          onClick={async () => {
            await locate();
            refreshGeo();
          }}
        >
          {t('Izinkan', 'Allow')}
        </Button>
      ),
    },
    {
      icon: BellRing,
      title: t('Notifikasi', 'Notifications'),
      text: t('Agar peringatan tetap muncul saat aplikasi di latar belakang.', 'So alerts still show while the app is in the background.'),
      state: notif,
      action: (
        <Button
          size="sm"
          variant="secondary"
          onClick={async () => {
            const p = await Notification.requestPermission();
            if (p === 'granted') setNotifications(true);
            refreshNotif();
          }}
        >
          {t('Izinkan', 'Allow')}
        </Button>
      ),
    },
    {
      icon: Vibrate,
      title: t('Getar', 'Vibration'),
      text: t('Tidak perlu izin — tergantung perangkat (umumnya Android).', 'No permission needed — depends on the device (mostly Android).'),
      state: canVibrate() ? 'granted' : 'unsupported',
    },
    {
      icon: Volume2,
      title: t('Suara (pembacaan teks)', 'Voice (text-to-speech)'),
      text: t('Menggunakan mesin suara bawaan perangkat.', "Uses the device's built-in speech engine."),
      state: canSpeak() ? 'granted' : 'unsupported',
    },
  ];

  const pill: Record<PermState, [string, string]> = {
    granted: [t('Siap', 'Ready'), 'bg-[var(--risk-safe-soft)] text-[var(--risk-safe-text)] ring-risk-safe/25'],
    prompt: [t('Belum diizinkan', 'Not allowed yet'), 'bg-[var(--risk-moderate-soft)] text-[var(--risk-moderate-text)] ring-risk-moderate/25'],
    denied: [t('Ditolak — ubah di browser', 'Denied — change in browser'), 'bg-[var(--risk-critical-soft)] text-[var(--risk-critical-text)] ring-risk-critical/25'],
    unsupported: [t('Tidak didukung', 'Not supported'), 'bg-neutral-100 text-muted ring-line'],
  };

  return (
    <ul className="divide-y divide-line">
      {rows.map((r) => (
        <li key={r.title} className="flex flex-wrap items-center gap-3.5 py-3.5">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-neutral-100 text-ink">
            <r.icon className="size-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1 basis-48">
            <p className="text-[14.5px] font-semibold">{r.title}</p>
            <p className="text-[12.5px] leading-snug text-muted">{r.text}</p>
          </div>
          <span className={cn('rounded-full px-2.5 py-1 text-[11.5px] font-semibold ring-1 ring-inset', pill[r.state][1])}>
            {pill[r.state][0]}
          </span>
          {r.state === 'prompt' && r.action}
        </li>
      ))}
    </ul>
  );
}

/* ── Drill launcher ─────────────────────────────────────────────────────── */

const DRILL_HAZARDS: { value: EmergencyHazard; icon: LucideIcon; label: () => string }[] = [
  { value: 'flood', icon: Waves, label: () => t('Banjir', 'Flood') },
  { value: 'fire', icon: Flame, label: () => t('Karhutla', 'Wildfire') },
  { value: 'smoke', icon: Wind, label: () => t('Asap', 'Smoke') },
  { value: 'weather', icon: CloudLightning, label: () => t('Cuaca', 'Storm') },
  { value: 'quake', icon: Activity, label: () => t('Gempa', 'Quake') },
];

export function DrillLauncher({ locationName }: { locationName: string }) {
  const [hazard, setHazard] = useState<EmergencyHazard>('flood');
  const flags = useAccessFlags();
  const [severity, setSeverity] = useState<'danger' | 'prepare'>('danger');
  const show = useEmergencyStore((s) => s.show);
  const lastDrillAt = useAccessStore((s) => s.lastDrillAt);
  const start = () =>
    show({
      key: `drill-${hazard}-${Date.now()}`,
      hazard,
      severity,
      title:
        severity === 'prepare'
          ? t(`Potensi ${EMERGENCY[hazard].noun} meningkat di sekitar Anda`, `${EMERGENCY[hazard].noun} risk is rising near you`)
          : t(`Ada peringatan ${EMERGENCY[hazard].noun} di sekitar Anda`, `${EMERGENCY[hazard].noun} warning near you`),
      location: locationName,
      source: t('Bukan keadaan darurat', 'Not an emergency'),
      official: false,
      drill: true,
    });
  return (
    <div>
      <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label={t('Jenis bencana latihan', 'Drill hazard')}>
        {DRILL_HAZARDS.map((h) => {
          const on = hazard === h.value;
          return (
            <button
              key={h.value}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setHazard(h.value)}
              className={cn(
                'flex min-w-0 flex-col items-center gap-1.5 rounded-xl border px-0.5 py-2.5 text-[10.5px] font-semibold tracking-[-0.01em] transition-all',
                on ? 'border-brand bg-brand-pale text-brand-dark ring-2 ring-brand/15' : 'border-line text-muted hover:border-line-strong hover:text-ink',
              )}
            >
              <h.icon className="size-5" style={{ color: on ? EMERGENCY[h.value].tint : undefined }} aria-hidden />
              {h.label()}
            </button>
          );
        })}
      </div>
      {flags.early && (
        <div className="mt-3 flex gap-1.5">
          <Chip active={severity === 'danger'} onClick={() => setSeverity('danger')}>
            {t('Bahaya', 'Danger')}
          </Chip>
          <Chip active={severity === 'prepare'} onClick={() => setSeverity('prepare')}>
            {t('Bersiap (lebih awal)', 'Get ready (early)')}
          </Chip>
        </div>
      )}
      <Button size="lg" className="mt-4 w-full" onClick={start}>
        <Play /> {t('Mulai latihan peringatan', 'Start alert drill')}
      </Button>
      <p className="mt-2.5 text-center text-[12px] text-muted">
        {lastDrillAt
          ? t(`Latihan terakhir ${timeAgo(lastDrillAt)}`, `Last drill ${timeAgo(lastDrillAt)}`)
          : t('Pesan latihan selalu diberi label LATIHAN.', 'Drill messages are always labelled DRILL.')}
      </p>
    </div>
  );
}

/* ── Live phone preview ─────────────────────────────────────────────────── */

export function PhonePreview() {
  const flags = useAccessFlags();
  const companion = useAccessStore((s) => s.companion);
  const who = companion?.relation || t('Ibu', 'Mum');
  return (
    <div className="relative mx-auto w-[210px]" aria-hidden>
      <div className="relative overflow-hidden rounded-[34px] border-[7px] border-[#171717] bg-[#171717] shadow-float">
        <div className="absolute left-1/2 top-1.5 z-20 h-4 w-16 -translate-x-1/2 rounded-full bg-[#171717]" />
        <div className="relative flex h-[380px] flex-col items-center bg-[radial-gradient(120%_85%_at_50%_0%,#E3262E_0%,#A31319_55%,#5E0A0D_100%)] px-4 pb-4 pt-9 text-center text-white">
          {flags.flash && <span className="absolute inset-0 animate-alarm-flash bg-[#ff3b3b]" />}
          <div className="relative flex w-full items-center justify-between font-mono text-[8px] uppercase tracking-[0.08em] text-white/80">
            <span>SiagaAI</span>
            <span className="flex items-center gap-1">
              {flags.vibrate && <Vibrate className="size-2.5 animate-[wiggle_0.5s_ease-in-out_infinite]" />}
              {flags.voice && <Volume2 className="size-2.5" />}
            </span>
          </div>
          <div className="relative mt-5 grid place-items-center">
            <span className="absolute size-20 animate-pulse-ring rounded-full bg-white/25" />
            <span className="relative grid size-[72px] place-items-center rounded-full bg-white">
              <Waves className="size-9 text-[#397EB8]" strokeWidth={2.3} />
            </span>
          </div>
          <p className="relative mt-4 text-[30px] font-black leading-none tracking-[-0.03em]">{t('BAHAYA', 'DANGER')}</p>
          {flags.simple ? (
            <>
              <p className="relative mt-2.5 text-[15px] font-extrabold leading-tight">
                {t(`Ada banjir. Telepon ${who}.`, `There is a flood. Call ${who}.`)}
              </p>
              <span className="relative mt-3">
                <CompanionAvatar companion={companion ?? { name: who }} size={46} className="ring-[3px] ring-white" />
              </span>
            </>
          ) : (
            <>
              <p className="relative mt-2.5 text-[12px] font-bold leading-snug">
                {t('Ada peringatan banjir di sekitar Anda', 'Flood warning near you')}
              </p>
              <p className="relative mt-3 rounded-lg bg-white/15 px-2.5 py-1.5 text-[10px] font-semibold leading-snug ring-1 ring-white/25">
                {t('Segera pindah ke tempat yang lebih tinggi.', 'Move to higher ground now.')}
              </p>
            </>
          )}
          <div className="relative mt-auto w-full space-y-1.5">
            <span className="block rounded-xl bg-white py-2.5 text-[12px] font-extrabold text-[#A31319]">
              {t('Saya Mengerti', 'I understand')}
            </span>
            <span className="flex gap-1.5">
              {flags.voice && <span className="flex-1 rounded-lg bg-white/15 py-1.5 text-[9px] font-bold">{t('Ulangi', 'Repeat')}</span>}
              <span className="flex-1 rounded-lg bg-white/15 py-1.5 text-[9px] font-bold">
                {t(`Telepon ${who}`, `Call ${who}`)}
              </span>
            </span>
          </div>
        </div>
      </div>
      {flags.voice && (
        <div className="absolute -right-10 top-24 rounded-2xl rounded-bl-md border border-line bg-surface px-3 py-2 text-[10.5px] font-semibold leading-snug text-ink shadow-lift">
          🔊 “{t('Bahaya! Ada peringatan banjir…', 'Danger! A flood warning…')}”
        </div>
      )}
      {flags.vibrate && (
        <div className="absolute -left-9 top-44 rounded-full border border-line bg-surface px-2.5 py-1.5 text-[10.5px] font-semibold text-ink shadow-lift">
          📳 {t('Getar', 'Buzz')}
        </div>
      )}
    </div>
  );
}
