import {
  BatteryCharging,
  BatteryFull,
  BatteryLow,
  BatteryMedium,
  Check,
  Copy,
  Crosshair,
  KeyRound,
  LifeBuoy,
  LocateFixed,
  LogOut,
  MapPin,
  MessageCircle,
  Navigation,
  Radio,
  RefreshCw,
  Share2,
  ShieldCheck,
  Siren,
  UserMinus,
  UserPlus,
  Users,
  Footprints,
  BellRing,
} from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { Ara } from '@/components/common/ara';
import { QrCode } from '@/components/common/lazy-qr';
import { RiskBadge } from '@/components/common/risk';
import { Button } from '@/components/ui/button';
import { Badge, Card, Input, Label } from '@/components/ui/primitives';
import { Dialog, DialogContent, Switch, Tip } from '@/components/ui/overlays';
import { Chip } from '@/features/location/location-picker';
import { useNow } from '@/hooks/use-misc';
import { formatDistance, timeAgo } from '@/lib/format';
import { haversineKm } from '@/lib/geo';
import { cn, sanitizeText } from '@/lib/utils';
import { t } from '@/lib/i18n';
import { useAuthStore, useProfileStore } from '@/stores';
import type { AgeGroup } from '@/types/domain';
import { FamilyMap, type MapMember } from './family-map';
import { ages, ageLabel, relationLabel, RELATIONS } from './labels';
import { circleActions } from './manager';
import {
  formatCode,
  generateCode,
  inviteLink,
  normalizeCode,
  STATUS_META,
  useCircleStore,
  type CheckStatus,
  type MemberState,
} from './model';

/* ═══ Section entry ═════════════════════════════════════════════════════ */

/** "Lacak Keluarga" — the live family-tracking section of the Family page. */
export function FamilyCircleSection() {
  const circle = useCircleStore((s) => s.circle);
  const [params, setParams] = useSearchParams();
  const [dialog, setDialog] = useState<'create' | 'join' | 'invite' | null>(null);
  const [joinCode, setJoinCode] = useState('');

  // Invite links: /app/family?join=CODE
  useEffect(() => {
    const raw = params.get('join');
    if (!raw) return;
    const code = normalizeCode(raw);
    const next = new URLSearchParams(params);
    next.delete('join');
    setParams(next, { replace: true });
    if (!code) return void toast.error(t('Kode undangan tidak valid', 'Invalid invite code'));
    if (useCircleStore.getState().circle?.code === code)
      return void toast.success(t('Kamu sudah ada di lingkar ini', 'You are already in this circle'));
    setJoinCode(formatCode(code));
    setDialog('join');
  }, [params, setParams]);

  return (
    <section aria-labelledby="circle-title" className="mb-6">
      {circle ? (
        <CircleLive onInvite={() => setDialog('invite')} />
      ) : (
        <CircleIntro onCreate={() => setDialog('create')} onJoin={() => setDialog('join')} />
      )}
      <SetupDialog
        mode={dialog === 'create' || dialog === 'join' ? dialog : null}
        initialCode={joinCode}
        onClose={() => {
          setDialog(null);
          setJoinCode('');
        }}
        onCreated={() => setDialog('invite')}
      />
      <InviteDialog open={dialog === 'invite'} onOpenChange={(o) => setDialog(o ? 'invite' : null)} />
    </section>
  );
}

/* ═══ Intro (not in a circle yet) ═══════════════════════════════════════ */

function CircleIntro({ onCreate, onJoin }: { onCreate: () => void; onJoin: () => void }) {
  return (
    <div className="relative overflow-hidden rounded-[20px] border border-line bg-surface shadow-soft">
      <div className="bg-topo absolute inset-0 opacity-[0.05]" aria-hidden />
      <div className="relative grid items-center gap-6 p-6 sm:p-8 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <Badge variant="brand" size="md">
            <Radio /> {t('Baru · Lacak Keluarga Live', 'New · Live Family Tracking')}
          </Badge>
          <h2 id="circle-title" className="text-balance mt-4 text-[26px] font-bold leading-tight tracking-[-0.03em] sm:text-[30px]">
            {t('Tahu keluargamu aman — tanpa harus menelepon satu per satu.', 'Know your family is safe — without calling everyone one by one.')}
          </h2>
          <ul className="mt-5 grid gap-2.5 text-[14px] sm:grid-cols-2">
            {(
              [
                [MapPin, t('Lokasi tiap anggota di satu peta', 'Every member on one map')],
                [ShieldCheck, t('Status “Aman / Butuh bantuan”', '“Safe / Need help” status')],
                [Siren, t('Tombol SOS ke seluruh keluarga', 'SOS button to the whole family')],
                [BellRing, t('“Minta kabar” dengan satu ketukan', 'One-tap “check in” request')],
              ] as const
            ).map(([Icon, text]) => (
              <li key={text} className="flex items-center gap-2.5">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand">
                  <Icon className="size-4" aria-hidden />
                </span>
                {text}
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <Button size="lg" onClick={onCreate}>
              <Users /> {t('Buat Lingkar Keluarga', 'Create Family Circle')}
            </Button>
            <Button size="lg" variant="secondary" onClick={onJoin}>
              <KeyRound /> {t('Gabung dengan kode', 'Join with a code')}
            </Button>
          </div>
          <p className="telemetry mt-4 flex items-start gap-1.5 normal-case tracking-normal">
            <ShieldCheck className="mt-0.5 size-3.5 shrink-0" />
            {t(
              'Hanya anggota dengan kode undangan yang bisa melihat. Lokasi dibagikan saat aplikasi terbuka & bisa dimatikan kapan saja — tidak disimpan di server.',
              'Only members with the invite code can see it. Location is shared while the app is open & can be turned off any time — never stored on a server.',
            )}
          </p>
        </div>
        <IntroArt />
      </div>
    </div>
  );
}

function IntroArt() {
  const dots = [
    { x: 22, y: 30, c: '#208A61', l: 'I' },
    { x: 68, y: 22, c: '#208A61', l: 'A' },
    { x: 58, y: 66, c: '#D99A22', l: 'K' },
    { x: 30, y: 72, c: '#C62A1F', l: 'N' },
  ];
  return (
    <div className="relative mx-auto hidden aspect-[4/3] w-full max-w-[420px] overflow-hidden rounded-[18px] border border-line bg-[#EEF1F4] sm:block dark:bg-[#131517]" aria-hidden>
      <div className="bg-dots absolute inset-0 opacity-70" />
      <svg className="absolute inset-0 size-full text-line-strong" viewBox="0 0 100 100" preserveAspectRatio="none">
        <path d="M22 30 L68 22 L58 66 L30 72 Z" fill="none" stroke="currentColor" strokeWidth="0.4" strokeDasharray="1.5 1.5" />
      </svg>
      {dots.map((d) => (
        <span key={d.l} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${d.x}%`, top: `${d.y}%` }}>
          <span className="absolute -inset-2 animate-pulse-ring rounded-full" style={{ background: `${d.c}40` }} />
          <span className="relative grid size-9 place-items-center rounded-full border-[3px] bg-surface text-[13px] font-bold shadow-lg" style={{ borderColor: d.c }}>
            {d.l}
          </span>
        </span>
      ))}
      <Ara pose="radio" size={150} className="absolute -bottom-2 right-1" />
    </div>
  );
}

/* ═══ Live circle ═══════════════════════════════════════════════════════ */

function CircleLive({ onInvite }: { onInvite: () => void }) {
  const circle = useCircleStore((s) => s.circle)!;
  const deviceId = useCircleStore((s) => s.deviceId);
  const members = useCircleStore((s) => s.members);
  const online = useCircleStore((s) => s.online);
  const connection = useCircleStore((s) => s.connection);
  const focus = useCircleStore((s) => s.focus);
  const me = useCircleStore((s) => s.me);
  const status = useCircleStore((s) => s.status);
  const statusAt = useCircleStore((s) => s.statusAt);
  const sharing = useCircleStore((s) => s.sharing);
  const precise = useCircleStore((s) => s.precise);
  const myPos = useCircleStore((s) => s.myPos);
  const profileName = useProfileStore((s) => s.profile.displayName);
  const authName = useAuthStore((s) => s.user?.name);
  useNow(30_000); // re-render so “last seen” times stay current

  const meState: MemberState = {
    id: deviceId,
    name: me.name || profileName || authName || t('Kamu', 'You'),
    relation: me.relation,
    ageGroup: me.ageGroup,
    status,
    statusAt,
    pos: sharing && myPos ? { ...myPos, precise } : undefined,
    updatedAt: new Date().toISOString(),
  };

  const others = useMemo(() => {
    const priority: Record<CheckStatus, number> = { help: 0, evacuating: 1, unknown: 2, safe: 3 };
    return Object.values(members).sort(
      (a, b) =>
        priority[a.status] - priority[b.status] ||
        Number(online.includes(b.id)) - Number(online.includes(a.id)) ||
        a.name.localeCompare(b.name),
    );
  }, [members, online]);

  const mapMembers: MapMember[] = [
    { state: meState, me: true, online: true },
    ...others.map((m) => ({ state: m, online: online.includes(m.id) })),
  ];
  const onlineCount = others.filter((m) => online.includes(m.id)).length;
  const needHelp = others.filter((m) => m.status === 'help');

  return (
    <Card className="overflow-hidden">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand text-white">
            <Radio className="size-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <h2 id="circle-title" className="truncate text-[17px] font-bold tracking-[-0.02em]">
              {circle.name}
            </h2>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <ConnectionPill />
              <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-subtle">
                {others.length + 1} {t('anggota', 'members')} · {onlineCount + 1} online
              </span>
            </div>
          </div>
          <div className="sm:hidden">
            <LeaveButton />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <CodeChip code={circle.code} />
          <Button size="sm" onClick={onInvite} className="max-sm:flex-1">
            <UserPlus /> {t('Undang', 'Invite')}
          </Button>
          <div className="hidden sm:block">
            <LeaveButton />
          </div>
        </div>
      </div>

      {needHelp.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 border-b border-risk-critical/30 bg-[var(--risk-critical-soft)] px-5 py-3 text-[var(--risk-critical-text)] sm:px-6" role="alert">
          <Siren className="size-5 shrink-0 animate-pulse" />
          <p className="min-w-0 flex-1 text-[14px] font-semibold">
            {needHelp.map((m) => m.name).join(', ')} {t('butuh bantuan sekarang', 'need help now')}
            {needHelp[0].pos?.place ? ` — ${needHelp[0].pos.place}` : ''}
          </p>
          <Button size="sm" variant="critical" onClick={() => useCircleStore.getState().focusMember(needHelp[0].id)}>
            <Crosshair /> {t('Lihat lokasi', 'See location')}
          </Button>
        </div>
      )}

      {connection === 'local' && (
        <p className="border-b border-line bg-raised px-5 py-2.5 text-[12.5px] text-muted sm:px-6">
          {t(
            'Mode perangkat: server realtime belum dikonfigurasi, jadi lingkar ini hanya tersinkron antar-tab di browser ini.',
            'Device mode: the realtime server is not configured, so this circle only syncs between tabs in this browser.',
          )}
        </p>
      )}

      <div className="grid lg:grid-cols-12">
        <FamilyMap members={mapMembers} focus={focus} className="h-[320px] sm:h-[400px] lg:col-span-7 lg:h-auto lg:min-h-[460px]" />
        <MyStatusPanel className="border-t border-line lg:col-span-5 lg:border-l lg:border-t-0" />
      </div>

      {/* Members */}
      <div className="border-t border-line">
        <div className="flex items-center justify-between px-5 pb-1 pt-4 sm:px-6">
          <h3 className="data-label">{t('Anggota keluarga', 'Family members')}</h3>
          {others.length > 0 && (
            <Button size="sm" variant="ghost" onClick={requestCheckIn}>
              <BellRing /> {t('Minta kabar semua', 'Ask everyone to check in')}
            </Button>
          )}
        </div>
        <ul className="divide-y divide-line">
          <MemberRow m={meState} me online myPos={null} />
          {others.map((m) => (
            <MemberRow key={m.id} m={m} online={online.includes(m.id)} myPos={meState.pos ?? null} />
          ))}
        </ul>
        {others.length === 0 && (
          <div className="flex flex-col items-center gap-3 border-t border-dashed border-line px-6 py-8 text-center">
            <p className="max-w-md text-[13.5px] text-muted">
              {t(
                'Belum ada anggota lain. Kirim kode undangan ke keluarga — mereka cukup membuka tautan & menekan “Gabung”.',
                'No other members yet. Send the invite code to your family — they just open the link & tap “Join”.',
              )}
            </p>
            <Button onClick={onInvite}>
              <UserPlus /> {t('Undang keluarga', 'Invite family')}
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}

function requestCheckIn() {
  circleActions.requestCheckIn();
  toast.success(t('Permintaan kabar terkirim', 'Check-in request sent'), {
    description: t('Anggota yang sedang online akan menerima notifikasi.', 'Members who are online will get a notification.'),
  });
}

function ConnectionPill() {
  const c = useCircleStore((s) => s.connection);
  const meta = {
    live: [t('Live', 'Live'), 'bg-risk-safe', true],
    local: [t('Mode perangkat', 'Device mode'), 'bg-risk-low', false],
    connecting: [t('Menghubungkan…', 'Connecting…'), 'bg-risk-moderate', true],
    error: [t('Terputus · mencoba lagi', 'Disconnected · retrying'), 'bg-risk-critical', false],
    idle: [t('Offline', 'Offline'), 'bg-neutral-400', false],
  } as const;
  const [label, dot, ping] = meta[c];
  return (
    <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-neutral-700">
      <span className="relative flex size-2">
        {ping && <span className={cn('absolute inset-0 animate-ping rounded-full opacity-60', dot)} />}
        <span className={cn('relative size-2 rounded-full', dot)} />
      </span>
      {label}
    </span>
  );
}

function CodeChip({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Tip content={t('Salin kode undangan', 'Copy invite code')}>
      <button
        type="button"
        onClick={async () => {
          await navigator.clipboard?.writeText(formatCode(code)).catch(() => undefined);
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        }}
        className="inline-flex h-9 items-center gap-2 rounded-lg border border-dashed border-line-strong bg-raised px-3 font-mono text-[12.5px] font-semibold tracking-[0.08em] transition-colors hover:border-neutral-400"
        aria-label={t(`Kode undangan ${formatCode(code)}, salin`, `Invite code ${formatCode(code)}, copy`)}
      >
        {formatCode(code)}
        {copied ? <Check className="size-3.5 text-risk-safe" /> : <Copy className="size-3.5 text-subtle" />}
      </button>
    </Tip>
  );
}

function LeaveButton() {
  const [confirm, setConfirm] = useState(false);
  return (
    <>
      <Tip content={t('Keluar dari lingkar', 'Leave circle')}>
        <Button size="icon-sm" variant="ghost" onClick={() => setConfirm(true)} aria-label={t('Keluar dari lingkar', 'Leave circle')}>
          <LogOut />
        </Button>
      </Tip>
      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent
          title={t('Keluar dari lingkar keluarga?', 'Leave the family circle?')}
          description={t(
            'Lokasi & statusmu berhenti dibagikan. Kamu bisa bergabung lagi dengan kode yang sama.',
            'Your location & status stop being shared. You can rejoin with the same code.',
          )}
        >
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setConfirm(false)}>
              {t('Batal', 'Cancel')}
            </Button>
            <Button
              variant="critical"
              onClick={() => {
                useCircleStore.getState().leave();
                setConfirm(false);
                toast.success(t('Kamu keluar dari lingkar keluarga', 'You left the family circle'));
              }}
            >
              <LogOut /> {t('Keluar', 'Leave')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

/* ═══ My status ═════════════════════════════════════════════════════════ */

function MyStatusPanel({ className }: { className?: string }) {
  const status = useCircleStore((s) => s.status);
  const statusAt = useCircleStore((s) => s.statusAt);
  const sharing = useCircleStore((s) => s.sharing);
  const precise = useCircleStore((s) => s.precise);
  const myPos = useCircleStore((s) => s.myPos);
  const meta = STATUS_META();

  const setStatus = (s: CheckStatus) => {
    const store = useCircleStore.getState();
    const prev = store.status;
    store.setStatus(s);
    if (s === 'help') {
      circleActions.sos();
      navigator.vibrate?.(200);
      if (!store.sharing) store.setSharing(true);
      toast.error(t('SOS terkirim ke keluarga', 'SOS sent to your family'), {
        description: t(
          'Lokasimu dibagikan. Jika darurat jiwa, hubungi 112.',
          'Your location is being shared. For life-threatening emergencies, call 112.',
        ),
        duration: 10_000,
        action: { label: t('Batalkan', 'Undo'), onClick: () => useCircleStore.getState().setStatus(prev === 'help' ? 'safe' : prev) },
      });
    } else toast.success(t(`Status: ${meta[s].short}`, `Status: ${meta[s].short}`));
  };

  return (
    <div className={cn('flex flex-col gap-5 p-5 sm:p-6', className)}>
      <div>
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="data-label">{t('Status saya', 'My status')}</h3>
          <span className="telemetry normal-case tracking-normal">{timeAgo(statusAt)}</span>
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-2" role="radiogroup" aria-label={t('Status saya', 'My status')}>
          {(['safe', 'evacuating'] as const).map((s) => (
            <StatusButton key={s} active={status === s} color={meta[s].color} onClick={() => setStatus(s)} icon={s === 'safe' ? <ShieldCheck /> : <Footprints />}>
              {meta[s].short}
            </StatusButton>
          ))}
        </div>
        <button
          type="button"
          role="radio"
          aria-checked={status === 'help'}
          onClick={() => setStatus('help')}
          className={cn(
            'mt-2 flex w-full items-center justify-center gap-2.5 rounded-xl px-4 py-3.5 text-[15px] font-extrabold uppercase tracking-[0.04em] text-white shadow-[0_8px_24px_-10px_rgb(198_42_31/0.8)] transition-transform active:scale-[0.98]',
            status === 'help' ? 'bg-risk-critical ring-4 ring-risk-critical/25' : 'bg-brand hover:bg-brand-dark',
          )}
        >
          <Siren className={cn('size-5', status === 'help' && 'animate-pulse')} />
          {status === 'help' ? t('SOS aktif — butuh bantuan', 'SOS active — need help') : t('SOS · Butuh bantuan', 'SOS · Need help')}
        </button>
      </div>

      <div className="rounded-2xl border border-line bg-raised p-4">
        <label className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2.5">
            <span className={cn('grid size-8 place-items-center rounded-lg', sharing ? 'bg-risk-safe text-white' : 'bg-neutral-100 text-neutral-500')}>
              <LocateFixed className="size-4" />
            </span>
            <span>
              <span className="block text-[14px] font-bold">{t('Bagikan lokasi', 'Share location')}</span>
              <span className="block text-[12px] text-muted">
                {sharing
                  ? myPos
                    ? `${myPos.place ?? t('Lokasi terkini', 'Current location')} · ${timeAgo(myPos.at)}`
                    : t('Mencari sinyal GPS…', 'Getting a GPS fix…')
                  : t('Mati — keluarga hanya melihat statusmu', 'Off — family only sees your status')}
              </span>
            </span>
          </span>
          <Switch
            checked={sharing}
            onCheckedChange={(v) => useCircleStore.getState().setSharing(v)}
            aria-label={t('Bagikan lokasi', 'Share location')}
          />
        </label>
        {sharing && (
          <div className="mt-3 flex flex-wrap gap-1.5 border-t border-line pt-3">
            <Chip active={precise} onClick={() => useCircleStore.getState().setPrecise(true)}>
              <Crosshair className="size-3.5" /> {t('Tepat', 'Precise')}
            </Chip>
            <Chip active={!precise} onClick={() => useCircleStore.getState().setPrecise(false)}>
              <MapPin className="size-3.5" /> {t('Perkiraan ±1 km', 'Approx. ±1 km')}
            </Chip>
          </div>
        )}
      </div>

      <div className="mt-auto grid grid-cols-2 gap-2">
        <Button variant="secondary" size="sm" onClick={requestCheckIn}>
          <BellRing /> {t('Minta kabar', 'Ask to check in')}
        </Button>
        <Button asChild variant="secondary" size="sm">
          <a href="tel:112">
            <LifeBuoy /> {t('Telepon 112', 'Call 112')}
          </a>
        </Button>
      </div>
      <p className="text-[11.5px] leading-relaxed text-subtle">
        {t(
          'Lokasi dibagikan hanya saat SiagaAI terbuka di perangkat ini. Tidak ada riwayat perjalanan yang disimpan.',
          'Location is shared only while SiagaAI is open on this device. No travel history is stored.',
        )}
      </p>
    </div>
  );
}

function StatusButton({
  active,
  color,
  icon,
  children,
  onClick,
}: {
  active: boolean;
  color: string;
  icon: ReactNode;
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      className={cn(
        'flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-[14px] font-bold transition-colors [&_svg]:size-[18px]',
        active ? 'text-white' : 'border-line bg-surface text-ink hover:border-line-strong',
      )}
      style={active ? { background: color, borderColor: color } : undefined}
    >
      {icon}
      {children}
    </button>
  );
}

/* ═══ Member row ════════════════════════════════════════════════════════ */

function MemberRow({
  m,
  me,
  online,
  myPos,
}: {
  m: MemberState;
  me?: boolean;
  online: boolean;
  myPos: { lat: number; lon: number } | null;
}) {
  const s = STATUS_META()[m.status];
  // Presence is the source of truth for "connected" (the transport drops members who leave).
  const live = me || online;
  const distance = !me && myPos && m.pos ? haversineKm(myPos, m.pos) : null;
  return (
    <li className={cn('flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4 sm:flex-nowrap sm:px-6', m.status === 'help' && 'bg-[var(--risk-critical-soft)]/60')}>
      <span className="relative shrink-0">
        <span
          className={cn(
            'grid size-11 place-items-center rounded-full border-[3px] text-[15px] font-bold',
            me ? 'bg-inverse text-on-inverse' : 'bg-raised text-ink',
          )}
          style={{ borderColor: s.color }}
          aria-hidden
        >
          {m.name.trim().charAt(0).toUpperCase() || '?'}
        </span>
        <span
          className={cn('absolute -bottom-0.5 -right-0.5 size-3.5 rounded-full ring-2 ring-surface', live ? 'bg-risk-safe' : 'bg-neutral-300')}
          aria-label={live ? 'online' : 'offline'}
        />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className="truncate text-[15px] font-bold">
            {m.name}
            {me && <span className="font-medium text-muted"> · {t('Kamu', 'You')}</span>}
          </p>
          <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-subtle">
            {relationLabel(m.relation)} · {ageLabel(m.ageGroup)}
          </span>
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1.5">
          <Badge variant={s.tone}>{s.short}</Badge>
          {m.risk && !me && <RiskBadge level={m.risk.level} label={`${t('Risiko', 'Risk')} ${m.risk.score}`} />}
          <span className="text-[12.5px] text-muted">
            {m.pos?.place ? (
              <>
                <MapPin className="-mt-0.5 mr-0.5 inline size-3" aria-hidden />
                {m.pos.place}
                {!m.pos.precise && ` (±1 km)`}
              </>
            ) : (
              t('Lokasi tidak dibagikan', 'Location not shared')
            )}
            {distance != null && ` · ${formatDistance(distance)}`}
          </span>
        </div>
        <p className="telemetry mt-1 normal-case tracking-normal">
          {me
            ? t('Perangkat ini', 'This device')
            : live
              ? t('Online sekarang', 'Online now')
              : `${t('Terakhir terlihat', 'Last seen')} ${timeAgo(m.updatedAt)}`}
          {m.battery && <BatteryInfo level={m.battery.level} charging={m.battery.charging} />}
        </p>
      </div>
      {!me && (
        <div className="flex shrink-0 gap-1.5 max-sm:w-full max-sm:pl-[60px]">
          {m.pos && (
            <>
              <Button size="sm" variant="secondary" onClick={() => useCircleStore.getState().focusMember(m.id)}>
                <Crosshair /> {t('Peta', 'Map')}
              </Button>
              <Button asChild size="sm" variant="secondary">
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${m.pos.lat},${m.pos.lon}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Navigation /> {t('Rute', 'Route')}
                </a>
              </Button>
            </>
          )}
          {!live && (
            <Tip content={t('Hapus dari daftar perangkat ini', 'Remove from this device’s list')}>
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label={t(`Hapus ${m.name} dari daftar`, `Remove ${m.name} from the list`)}
                onClick={() => useCircleStore.getState().forget(m.id)}
              >
                <UserMinus />
              </Button>
            </Tip>
          )}
        </div>
      )}
    </li>
  );
}

function BatteryInfo({ level, charging }: { level: number; charging: boolean }) {
  const Icon = charging ? BatteryCharging : level > 0.6 ? BatteryFull : level > 0.25 ? BatteryMedium : BatteryLow;
  return (
    <span className={cn('ml-2 inline-flex items-center gap-1', level <= 0.15 && !charging && 'text-risk-critical')}>
      <Icon className="size-3.5" aria-hidden /> {Math.round(level * 100)}%
    </span>
  );
}

/* ═══ Create / Join dialog ══════════════════════════════════════════════ */

function SetupDialog({
  mode,
  initialCode,
  onClose,
  onCreated,
}: {
  mode: 'create' | 'join' | null;
  initialCode: string;
  onClose: () => void;
  onCreated: () => void;
}) {
  const profileName = useProfileStore((s) => s.profile.displayName);
  const authName = useAuthStore((s) => s.user?.name);
  const existing = useCircleStore((s) => s.circle);
  const savedMe = useCircleStore((s) => s.me);
  const [circleName, setCircleName] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [relation, setRelation] = useState('Lainnya');
  const [ageGroup, setAgeGroup] = useState<AgeGroup>('adult');
  const [share, setShare] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!mode) return;
    setCircleName(t('Keluarga Kita', 'Our Family'));
    setCode(initialCode);
    setName(savedMe.name || profileName || authName || '');
    setRelation(savedMe.relation || 'Lainnya');
    setAgeGroup(savedMe.ageGroup || 'adult');
    setShare(true);
    setError(null);
    // Only when the dialog opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = sanitizeText(name, 40).trim();
    if (!cleanName) return setError(t('Isi namamu agar keluarga mengenalimu', 'Enter your name so your family recognises you'));
    const me = { name: cleanName, relation, ageGroup };
    const store = useCircleStore.getState();
    if (mode === 'join') {
      const c = normalizeCode(code);
      if (!c) return setError(t('Kode harus 10 karakter, mis. ABCDE-FGH23', 'The code must be 10 characters, e.g. ABCDE-FGH23'));
      store.join(c, me);
      toast.success(t('Berhasil bergabung 🎉', 'Joined 🎉'), {
        description: t('Kamu sekarang bisa melihat anggota keluarga yang online.', 'You can now see family members who are online.'),
      });
    } else {
      store.create(sanitizeText(circleName, 40), me);
      onCreated();
    }
    store.setSharing(share);
    if (mode === 'join') onClose();
  };

  return (
    <Dialog open={mode != null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        title={mode === 'join' ? t('Gabung lingkar keluarga', 'Join a family circle') : t('Buat lingkar keluarga', 'Create a family circle')}
        description={
          mode === 'join'
            ? t('Masukkan kode undangan dari anggota keluargamu.', 'Enter the invite code from your family member.')
            : t('Kamu akan mendapat kode undangan untuk dibagikan ke keluarga.', 'You will get an invite code to share with your family.')
        }
      >
        <form onSubmit={submit} className="space-y-4" noValidate>
          {existing && (
            <p className="rounded-xl bg-[var(--risk-moderate-soft)] px-3.5 py-2.5 text-[12.5px] text-[var(--risk-moderate-text)]">
              {t(`Kamu akan keluar dari “${existing.name}”.`, `You will leave “${existing.name}”.`)}
            </p>
          )}
          {mode === 'join' ? (
            <div>
              <Label htmlFor="circle-code">{t('Kode undangan', 'Invite code')}</Label>
              <Input
                id="circle-code"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="ABCDE-FGH23"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                className="h-12 text-center font-mono text-[18px] tracking-[0.2em]"
              />
            </div>
          ) : (
            <div>
              <Label htmlFor="circle-name">{t('Nama lingkar', 'Circle name')}</Label>
              <Input id="circle-name" value={circleName} maxLength={40} onChange={(e) => setCircleName(e.target.value)} />
            </div>
          )}
          <div>
            <Label htmlFor="circle-me">{t('Namamu (terlihat oleh keluarga)', 'Your name (visible to family)')}</Label>
            <Input id="circle-me" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder={t('mis. Ibu Sari', 'e.g. Mum')} />
          </div>
          <div role="group" aria-label={t('Peranmu di keluarga', 'Your role in the family')}>
            <p className="mb-2 text-[13px] font-semibold">{t('Peranmu di keluarga', 'Your role in the family')}</p>
            <div className="flex flex-wrap gap-1.5">
              {RELATIONS.map((r) => (
                <Chip key={r} active={relation === r} onClick={() => setRelation(r)}>
                  {relationLabel(r)}
                </Chip>
              ))}
            </div>
          </div>
          <div role="group" aria-label={t('Kelompok usia', 'Age group')}>
            <p className="mb-2 text-[13px] font-semibold">{t('Kelompok usia', 'Age group')}</p>
            <div className="flex flex-wrap gap-1.5">
              {ages().map((a) => (
                <Chip key={a.value} active={ageGroup === a.value} onClick={() => setAgeGroup(a.value)}>
                  {a.label}
                </Chip>
              ))}
            </div>
          </div>
          <label className="flex items-center justify-between gap-4 rounded-xl border border-line bg-raised px-4 py-3">
            <span>
              <span className="block text-[14px] font-semibold">{t('Bagikan lokasiku', 'Share my location')}</span>
              <span className="block text-[12px] text-muted">{t('Bisa dimatikan kapan saja', 'Can be turned off any time')}</span>
            </span>
            <Switch checked={share} onCheckedChange={setShare} aria-label={t('Bagikan lokasiku', 'Share my location')} />
          </label>
          {error && <p className="text-[13px] font-medium text-risk-critical">{error}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="secondary" onClick={onClose}>
              {t('Batal', 'Cancel')}
            </Button>
            <Button type="submit">
              {mode === 'join' ? (
                <>
                  <KeyRound /> {t('Gabung', 'Join')}
                </>
              ) : (
                <>
                  <Users /> {t('Buat lingkar', 'Create circle')}
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ═══ Invite dialog ═════════════════════════════════════════════════════ */

function InviteDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const circle = useCircleStore((s) => s.circle);
  const [rotate, setRotate] = useState(false);
  if (!circle) return null;
  const link = inviteLink(circle.code);
  const message = t(
    `Ayo gabung lingkar keluarga “${circle.name}” di SiagaAI supaya kita bisa saling pantau saat darurat.\nKode: ${formatCode(circle.code)}\n${link}`,
    `Join our family circle “${circle.name}” on SiagaAI so we can look out for each other in emergencies.\nCode: ${formatCode(circle.code)}\n${link}`,
  );
  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'SiagaAI', text: message });
        return;
      } catch {
        /* cancelled — fall through to copy */
      }
    }
    await navigator.clipboard?.writeText(message).catch(() => undefined);
    toast.success(t('Pesan undangan disalin', 'Invite message copied'));
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setRotate(false);
        onOpenChange(o);
      }}
    >
      <DialogContent
        title={t('Undang keluarga', 'Invite your family')}
        description={t('Mereka cukup memindai QR atau membuka tautan, lalu menekan “Gabung”.', 'They just scan the QR or open the link, then tap “Join”.')}
      >
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
          <QrCode value={link} className="size-40 shrink-0 border border-line p-1.5" label={t('Kode QR undangan', 'Invite QR code')} />
          <div className="w-full min-w-0 text-center sm:text-left">
            <p className="data-label">{t('Kode undangan', 'Invite code')}</p>
            <p className="mt-1 select-all font-mono text-[28px] font-bold tracking-[0.12em]">{formatCode(circle.code)}</p>
            <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
              <Button size="sm" onClick={share}>
                <Share2 /> {t('Bagikan', 'Share')}
              </Button>
              <Button asChild size="sm" variant="secondary">
                <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer">
                  <MessageCircle /> WhatsApp
                </a>
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={async () => {
                  await navigator.clipboard?.writeText(link).catch(() => undefined);
                  toast.success(t('Tautan disalin', 'Link copied'));
                }}
              >
                <Copy /> {t('Salin tautan', 'Copy link')}
              </Button>
            </div>
          </div>
        </div>
        <p className="mt-5 flex items-start gap-2 rounded-xl bg-raised px-3.5 py-3 text-[12.5px] text-muted">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-risk-safe" />
          {t(
            'Siapa pun yang memegang kode ini bisa melihat lokasi yang dibagikan di lingkar. Bagikan hanya ke keluarga.',
            'Anyone holding this code can see locations shared in the circle. Share it with family only.',
          )}
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
          <span className="text-[12.5px] text-muted">
            {rotate
              ? t('Anggota lain perlu bergabung ulang dengan kode baru.', 'Other members will need to rejoin with the new code.')
              : t('Kode tersebar ke orang lain?', 'Code shared with the wrong person?')}
          </span>
          <Button
            size="sm"
            variant={rotate ? 'critical' : 'ghost'}
            onClick={() => {
              if (!rotate) return setRotate(true);
              const s = useCircleStore.getState();
              useCircleStore.setState({
                circle: { ...s.circle!, code: generateCode() },
                members: {},
              });
              setRotate(false);
              toast.success(t('Kode baru dibuat', 'New code created'));
            }}
          >
            <RefreshCw /> {rotate ? t('Ya, ganti kode', 'Yes, change code') : t('Ganti kode', 'Change code')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ═══ Dashboard widget ══════════════════════════════════════════════════ */

/** Compact family status for the dashboard. */
export function FamilyCircleWidget({ className }: { className?: string }) {
  const circle = useCircleStore((s) => s.circle);
  const members = useCircleStore((s) => s.members);
  const online = useCircleStore((s) => s.online);
  const status = useCircleStore((s) => s.status);
  const meta = STATUS_META();
  const list = Object.values(members);
  const help = list.filter((m) => m.status === 'help');
  return (
    <Card className={cn('relative overflow-hidden', className)}>
      <div className="flex items-start justify-between gap-3 px-5 pb-2 pt-5 sm:px-6">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-[15px] font-bold tracking-[-0.01em]">
            <Radio className="size-4 text-brand" /> {t('Lacak Keluarga', 'Family Tracking')}
          </p>
          <p className="mt-0.5 truncate text-[12.5px] text-muted">
            {circle
              ? `${circle.name} · ${online.length + 1}/${list.length + 1} online`
              : t('Lihat lokasi & status aman keluarga secara live', 'See your family’s location & safety live')}
          </p>
        </div>
        {circle && <ConnectionPill />}
      </div>
      <div className="px-5 pb-5 sm:px-6">
        {!circle ? (
          <div className="mt-2 flex items-center gap-3">
            <div className="flex -space-x-2" aria-hidden>
              {['I', 'A', 'K'].map((c, i) => (
                <span key={c} className={cn('grid size-9 place-items-center rounded-full text-[12px] font-bold ring-2 ring-surface', i === 0 ? 'bg-brand text-white' : 'bg-neutral-100 text-neutral-700')}>
                  {c}
                </span>
              ))}
            </div>
            <Button asChild size="sm" className="ml-auto">
              <Link to="/app/family">
                <Users /> {t('Mulai', 'Start')}
              </Link>
            </Button>
          </div>
        ) : (
          <>
            {help.length > 0 && (
              <p className="mb-3 flex items-center gap-2 rounded-xl bg-[var(--risk-critical-soft)] px-3 py-2 text-[13px] font-semibold text-[var(--risk-critical-text)]" role="alert">
                <Siren className="size-4 animate-pulse" /> {help.map((m) => m.name).join(', ')} {t('butuh bantuan', 'needs help')}
              </p>
            )}
            <ul className="space-y-2">
              {list.slice(0, 4).map((m) => (
                <li key={m.id} className="flex items-center gap-3">
                  <span className="relative">
                    <span className="grid size-8 place-items-center rounded-full border-2 bg-raised text-[12px] font-bold" style={{ borderColor: meta[m.status].color }}>
                      {m.name.charAt(0).toUpperCase()}
                    </span>
                    <span className={cn('absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full ring-2 ring-surface', online.includes(m.id) ? 'bg-risk-safe' : 'bg-neutral-300')} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-semibold">{m.name}</span>
                    <span className="block truncate text-[11.5px] text-muted">
                      {m.pos?.place ?? t('Lokasi tidak dibagikan', 'Location not shared')} · {timeAgo(m.updatedAt)}
                    </span>
                  </span>
                  <Badge variant={meta[m.status].tone}>{meta[m.status].short}</Badge>
                </li>
              ))}
              {list.length === 0 && <li className="text-[13px] text-muted">{t('Belum ada anggota lain — undang keluargamu.', 'No other members yet — invite your family.')}</li>}
            </ul>
            <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3">
              <span className="text-[12.5px] text-muted">
                {t('Status kamu', 'Your status')}: <b style={{ color: meta[status].color }}>{meta[status].short}</b>
              </span>
              <Button asChild size="sm" variant="secondary">
                <Link to="/app/family">
                  <MapPin /> {t('Buka peta', 'Open map')}
                </Link>
              </Button>
            </div>
          </>
        )}
      </div>
    </Card>
  );
}
