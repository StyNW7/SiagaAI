import {
  ArrowUpRight,
  BellRing,
  HandHeart,
  LocateFixed,
  TriangleAlert,
  LifeBuoy,
  Loader2,
  MessageCircle,
  PhoneCall,
  Play,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { SheetContent } from '@/components/ui/overlays';
import { useGeolocation } from '@/hooks/use-geolocation';
import { useHideOnScroll } from '@/hooks/use-misc';
import { useActiveLocation } from '@/hooks/use-siaga-data';
import { timeAgo } from '@/lib/format';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useSettings } from '@/stores';
import { CompanionAvatar, NeedBadge } from './components';
import { canNotify, formatPhone, freshFix, mapsLink, openExternal, telHref, waHref } from './device';
import { EMERGENCY, helpMessage, safeMessage } from './emergency-content';
import { useEmergencyStore } from './emergency-store';
import { useAccessStore } from './store';

/** Companion hand-offs available any time (outside an alert). */
export function useCompanionActions() {
  const companion = useAccessStore((s) => s.companion);
  const needs = useAccessStore((s) => s.needs);
  const aids = useAccessStore((s) => s.aids);
  const markSafe = useAccessStore((s) => s.markSafe);
  const location = useActiveLocation();
  const [busy, setBusy] = useState<null | 'help' | 'safe'>(null);

  const send = async (kind: 'help' | 'safe') => {
    setBusy(kind);
    const fix = await freshFix(location);
    setBusy(null);
    const input = {
      hazard: null,
      location: location.name,
      link: mapsLink(fix.lat, fix.lon),
      precise: fix.precise,
      drill: false,
      needs,
      aids,
    };
    if (kind === 'safe') markSafe();
    openExternal(waHref(companion?.phone ?? null, kind === 'help' ? helpMessage(input) : safeMessage(input)));
    toast.success(t('Pesan WhatsApp siap dikirim', 'WhatsApp message ready to send'));
  };

  return {
    companion,
    busy,
    call: () => openExternal(companion ? telHref(companion.phone) : 'tel:112'),
    help: () => send('help'),
    safe: () => send('safe'),
  };
}

/**
 * Dashboard strip shown while Mode Disabilitas is on: who to call, one-tap help & a drill.
 * Large targets, placed high on the page so they are reachable without hunting.
 */
export function AccessQuickPanel() {
  const needs = useAccessStore((s) => s.needs);
  const lastSafeAt = useAccessStore((s) => s.lastSafeAt);
  const physical = needs.includes('physical');
  const { companion, busy, call, help, safe } = useCompanionActions();
  const show = useEmergencyStore((s) => s.show);
  const location = useActiveLocation();
  if (!needs.length) return null;

  const autoOff = location.source === 'default';

  const drill = () =>
    show({
      key: `drill-flood-${Date.now()}`,
      hazard: 'flood',
      severity: 'danger',
      title: t(`Ada peringatan ${EMERGENCY.flood.noun} di sekitar Anda`, `${EMERGENCY.flood.noun} warning near you`),
      location: location.name,
      source: t('Bukan keadaan darurat', 'Not an emergency'),
      official: false,
      drill: true,
    });

  return (
    <section
      aria-label={t('Mode Disabilitas', 'Accessibility Mode')}
      className="mb-6 overflow-hidden rounded-[18px] border border-line bg-surface shadow-soft"
    >
      <div className="flex flex-col gap-4 p-4 sm:p-5 xl:flex-row xl:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-3.5">
          {companion ? (
            <CompanionAvatar companion={companion} size={52} className="ring-4 ring-brand-soft" />
          ) : (
            <span className="grid size-[52px] shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
              <HandHeart className="size-6" aria-hidden />
            </span>
          )}
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] font-bold leading-tight">
              {t('Mode Disabilitas aktif', 'Accessibility Mode on')}
              <span className="flex flex-wrap gap-1">
                {needs.map((n) => (
                  <NeedBadge key={n} need={n} className="py-0.5 text-[11px]" />
                ))}
              </span>
            </p>
            <p className="mt-1 truncate text-[13px] text-muted">
              {companion
                ? t(
                    `Pendamping: ${companion.name} (${companion.relation}) · ${formatPhone(companion.phone)}`,
                    `Companion: ${companion.name} (${companion.relation}) · ${formatPhone(companion.phone)}`,
                  )
                : t('Belum ada kontak pendamping.', 'No companion contact yet.')}
              {lastSafeAt && ` · ${t('Kabar aman', 'Safe check-in')} ${timeAgo(lastSafeAt)}`}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          {companion ? (
            <>
              <QuickBtn onClick={call} icon={<PhoneCall />} tone="dark">
                {t(`Telepon ${companion.relation}`, `Call ${companion.relation}`)}
              </QuickBtn>
              <QuickBtn
                onClick={physical ? help : safe}
                icon={busy ? <Loader2 className="animate-spin" /> : physical ? <LifeBuoy /> : <ShieldCheck />}
                tone={physical ? 'brand' : 'safe'}
              >
                {physical ? t('Butuh bantuan', 'Need help') : t('Saya aman', "I'm safe")}
              </QuickBtn>
            </>
          ) : (
            <QuickBtn to="/app/access#pendamping" icon={<UserPlus />} tone="brand">
              {t('Tambah pendamping', 'Add companion')}
            </QuickBtn>
          )}
          <QuickBtn onClick={drill} icon={<Play />}>
            {t('Latihan', 'Drill')}
          </QuickBtn>
          <QuickBtn to="/app/access" icon={<ArrowUpRight />}>
            {t('Atur', 'Settings')}
          </QuickBtn>
        </div>
      </div>
      <ProtectionStatus autoOff={autoOff} />
    </section>
  );
}

/**
 * Tells the user, in plain words, whether automatic alerts can actually reach them —
 * and fixes each gap with one tap (location, notifications).
 */
function ProtectionStatus({ autoOff }: { autoOff: boolean }) {
  const { locate, busy } = useGeolocation();
  const setNotifications = useSettings((s) => s.setNotifications);
  const notificationsOn = useSettings((s) => s.notifications);
  const [perm, setPerm] = useState(() => (canNotify() ? Notification.permission : 'denied'));
  const notifOk = !canNotify() || (perm === 'granted' && notificationsOn);
  const items = [
    {
      ok: !autoOff,
      good: t('Peringatan otomatis aktif untuk lokasimu', 'Automatic alerts are on for your location'),
      bad: t('Peringatan otomatis belum aktif — lokasimu belum dipilih', 'Automatic alerts are off — your location is not set'),
      fix: (
        <QuickBtn onClick={() => void locate()} icon={busy ? <Loader2 className="animate-spin" /> : <LocateFixed />} tone="brand">
          {t('Pakai lokasi saya', 'Use my location')}
        </QuickBtn>
      ),
    },
    {
      ok: notifOk,
      good: t('Notifikasi aktif saat aplikasi ditutup', 'Notifications on while the app is closed'),
      bad:
        perm === 'denied'
          ? t('Notifikasi diblokir di browser — buka pengaturan situs untuk mengizinkan', 'Notifications are blocked in the browser — allow them in site settings')
          : t('Izinkan notifikasi agar peringatan muncul saat aplikasi ditutup', 'Allow notifications so alerts show while the app is closed'),
      fix:
        perm === 'denied' ? null : (
          <QuickBtn
            onClick={async () => {
              const p = await Notification.requestPermission();
              setPerm(p);
              if (p === 'granted') {
                setNotifications(true);
                toast.success(t('Notifikasi peringatan aktif', 'Alert notifications on'));
              }
            }}
            icon={<BellRing />}
          >
            {t('Izinkan notifikasi', 'Allow notifications')}
          </QuickBtn>
        ),
    },
  ];
  const gaps = items.filter((i) => !i.ok);
  return (
    <div
      className={cn(
        'border-t px-4 py-3 sm:px-5',
        gaps.length ? 'border-risk-moderate/30 bg-[var(--risk-moderate-soft)]' : 'border-line bg-raised',
      )}
      role={gaps.length ? 'status' : undefined}
    >
      {gaps.length === 0 ? (
        <p className="flex items-center gap-2 text-[13px] font-semibold text-[var(--risk-safe-text)]">
          <ShieldCheck className="size-4 shrink-0" aria-hidden />
          {t('Perlindungan lengkap: peringatan otomatis & notifikasi aktif.', 'Fully protected: automatic alerts & notifications are on.')}
        </p>
      ) : (
        <ul className="space-y-2.5">
          {gaps.map((g) => (
            <li key={g.bad} className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="flex min-w-0 flex-1 basis-60 items-start gap-2 text-[13px] font-semibold text-[var(--risk-moderate-text)]">
                <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden /> {g.bad}
              </span>
              {g.fix}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function QuickBtn({
  children,
  icon,
  onClick,
  to,
  tone = 'default',
}: {
  children: ReactNode;
  icon: ReactNode;
  onClick?: () => void;
  to?: string;
  tone?: 'default' | 'dark' | 'brand' | 'safe';
}) {
  const cls = cn(
    'inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-[14px] font-semibold transition-colors [&_svg]:size-4 [&_svg]:shrink-0',
    {
      default: 'border border-line bg-surface text-ink hover:border-line-strong hover:bg-raised',
      dark: 'bg-inverse text-on-inverse hover:bg-inverse-hover',
      brand: 'bg-brand text-white hover:bg-brand-dark',
      safe: 'bg-[var(--risk-safe-soft)] text-[var(--risk-safe-text)] ring-1 ring-inset ring-risk-safe/30 hover:brightness-95',
    }[tone],
  );
  return to ? (
    <Link to={to} className={cls}>
      {icon}
      {children}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {icon}
      {children}
    </button>
  );
}

/**
 * Floating "Bantuan" button for phones (bottom-left, in thumb reach) while the mode is on.
 * Opens a sheet with the companion & help actions.
 */
export function AccessFab() {
  const needs = useAccessStore((s) => s.needs);
  const [open, setOpen] = useState(false);
  const hidden = useHideOnScroll();
  const physical = needs.includes('physical');
  const { companion, busy, call, help, safe } = useCompanionActions();
  if (!needs.length) return null;

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Trigger asChild>
        <button
          type="button"
          className={cn(
            'fixed left-4 z-40 flex h-14 items-center gap-2 rounded-full bg-brand pl-2 pr-4 text-[14px] font-bold text-white shadow-[0_10px_30px_rgb(163_19_25/0.35)] transition-all duration-300 md:hidden',
            'bottom-[calc(5.5rem+var(--safe-bottom))]',
            hidden && 'pointer-events-none translate-y-4 opacity-0',
          )}
          aria-label={t('Bantuan cepat & pendamping', 'Quick help & companion')}
        >
          {companion ? (
            <CompanionAvatar companion={companion} size={40} className="ring-2 ring-white/80" />
          ) : (
            <span className="grid size-10 place-items-center rounded-full bg-white/15">
              <HandHeart className="size-5" aria-hidden />
            </span>
          )}
          {t('Bantuan', 'Help')}
        </button>
      </DialogPrimitive.Trigger>
      <SheetContent side="bottom" title={t('Bantuan cepat', 'Quick help')}>
        <div className="scrollbar-thin space-y-3 overflow-y-auto px-5 pb-[calc(1.25rem+var(--safe-bottom))] pt-4">
          {companion && (
            <div className="flex items-center gap-3.5 rounded-2xl bg-raised p-3.5 ring-1 ring-line">
              <CompanionAvatar companion={companion} size={56} />
              <div className="min-w-0">
                <p className="truncate text-[16px] font-bold">{companion.name}</p>
                <p className="text-[13px] text-muted">
                  {companion.relation} · {formatPhone(companion.phone)}
                </p>
              </div>
            </div>
          )}
          <SheetAction onClick={call} icon={<PhoneCall />} tone="dark">
            {companion ? t(`Telepon ${companion.relation}`, `Call ${companion.relation}`) : t('Telepon 112', 'Call 112')}
          </SheetAction>
          <SheetAction onClick={help} icon={busy === 'help' ? <Loader2 className="animate-spin" /> : physical ? <LifeBuoy /> : <MessageCircle />} tone="brand">
            {physical ? t('Butuh Bantuan Evakuasi', 'I need evacuation help') : t('Kirim lokasi & minta bantuan', 'Send location & ask for help')}
          </SheetAction>
          <SheetAction onClick={safe} icon={busy === 'safe' ? <Loader2 className="animate-spin" /> : <ShieldCheck />} tone="safe">
            {t('Saya Sudah Aman', 'I am safe')}
          </SheetAction>
          {companion && (
            <SheetAction onClick={() => openExternal('tel:112')} icon={<PhoneCall />}>
              {t('Telepon 112 (darurat)', 'Call 112 (emergency)')}
            </SheetAction>
          )}
          <Link
            to="/app/access"
            onClick={() => setOpen(false)}
            className="flex items-center justify-center gap-1.5 pt-1 text-[13.5px] font-semibold text-muted hover:text-ink"
          >
            {t('Pengaturan Mode Disabilitas', 'Accessibility Mode settings')} <ArrowUpRight className="size-4" />
          </Link>
        </div>
      </SheetContent>
    </DialogPrimitive.Root>
  );
}

function SheetAction({
  children,
  icon,
  onClick,
  tone = 'default',
}: {
  children: ReactNode;
  icon: ReactNode;
  onClick: () => void;
  tone?: 'default' | 'dark' | 'brand' | 'safe';
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex min-h-14 w-full items-center gap-3 rounded-2xl px-4 text-left text-[16px] font-bold [&_svg]:size-6 [&_svg]:shrink-0',
        {
          default: 'border border-line bg-surface text-ink',
          dark: 'bg-inverse text-on-inverse',
          brand: 'bg-brand text-white',
          safe: 'bg-surface text-[var(--risk-safe-text)] ring-2 ring-inset ring-risk-safe/40',
        }[tone],
      )}
    >
      {icon}
      {children}
    </button>
  );
}

/** Compact status card for Profile & Settings: what is on, who the companion is, and a CTA. */
export function AccessSummaryCard({ className }: { className?: string }) {
  const needs = useAccessStore((s) => s.needs);
  const companion = useAccessStore((s) => s.companion);
  const active = needs.length > 0;
  return (
    <section
      className={cn(
        '@container relative overflow-hidden rounded-card border border-line bg-surface p-5 shadow-soft sm:p-6',
        className,
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-[radial-gradient(circle,color-mix(in_oklab,var(--color-brand)_14%,transparent),transparent_70%)]"
      />
      <div className="relative flex flex-col gap-4 @lg:flex-row @lg:items-center">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand text-white shadow-[0_6px_18px_rgb(163_19_25/0.3)]">
          <HandHeart className="size-6" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 text-[16px] font-bold leading-tight">
            {t('Mode Disabilitas', 'Accessibility Mode')}
            <span
              className={cn(
                'rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset',
                active
                  ? 'bg-[var(--risk-safe-soft)] text-[var(--risk-safe-text)] ring-risk-safe/25'
                  : 'bg-neutral-100 text-muted ring-line',
              )}
            >
              {active ? t('Aktif', 'On') : t('Nonaktif', 'Off')}
            </span>
          </p>
          {active ? (
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {needs.map((n) => (
                <NeedBadge key={n} need={n} />
              ))}
              {companion && (
                <span className="ml-1 inline-flex items-center gap-1.5 text-[12.5px] text-muted">
                  <CompanionAvatar companion={companion} size={22} /> {companion.name}
                </span>
              )}
            </div>
          ) : (
            <p className="mt-1 text-[13px] leading-relaxed text-muted">
              {t(
                'Peringatan lewat layar & getar (Tuli), suara (netra), bantuan evakuasi lebih awal (fisik), atau satu langkah sederhana (intelektual) — bersama pendamping.',
                'Alerts by screen & vibration (Deaf), voice (blind), earlier evacuation help (physical) or one simple step (intellectual) — with a companion.',
              )}
            </p>
          )}
        </div>
        <Link
          to="/app/access"
          className={cn(
            'inline-flex h-10 shrink-0 items-center justify-center gap-1.5 self-start rounded-[10px] px-4 text-[13.5px] font-semibold transition-colors @lg:self-auto',
            active ? 'border border-line-strong/80 bg-surface text-ink hover:bg-raised' : 'bg-brand text-white hover:bg-brand-dark',
          )}
        >
          {active ? t('Atur', 'Manage') : t('Aktifkan', 'Turn on')} <ArrowUpRight className="size-4" aria-hidden />
        </Link>
      </div>
    </section>
  );
}
