/**
 * PWA installation — one entry point ("Unduh Aplikasi") that always does the right thing:
 *  - Chromium (Android, Windows, macOS, ChromeOS): the native install prompt, in one tap.
 *  - iPhone / iPad, Safari on Mac, Firefox, Samsung Internet: a short picture guide for that browser.
 *  - In-app browsers (Instagram, WhatsApp, TikTok…): how to reopen the page in a real browser.
 *  - Already installed: "Buka Aplikasi".
 * The `beforeinstallprompt` listener is registered at module load (imported from main.tsx),
 * so the event is never missed on the landing page.
 */
import {
  ArrowRight,
  BellRing,
  Check,
  Compass,
  Copy,
  Download,
  EllipsisVertical,
  ExternalLink,
  Laptop,
  Menu,
  MonitorDown,
  Plus,
  Share,
  Smartphone,
  SquarePlus,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { Ara } from '@/components/common/ara';
import { QrCode } from '@/components/common/lazy-qr';
import { Button, type ButtonProps } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/overlays';
import { cn } from '@/lib/utils';
import { t } from '@/lib/i18n';

import { useInstallPrompt, type InstallPlatform } from './install-state';

export { isStandalone, useInstallPrompt } from './install-state';

const SNOOZE_KEY = 'siaga.install.dismissedAt';
const SNOOZE_MS = 14 * 24 * 3_600_000;

const isMobilePlatform = (p: InstallPlatform) => p === 'ios' || p.startsWith('android') || p === 'in-app';

/* ── Install button + dialog ──────────────────────────────────────────── */

/**
 * The single "Unduh Aplikasi" button. One tap installs where the browser allows it;
 * otherwise it opens the guide for the visitor's own browser.
 */
export function InstallButton({
  children,
  openLabel,
  onInstalled,
  ...props
}: ButtonProps & { openLabel?: string; onInstalled?: () => void }) {
  const pwa = useInstallPrompt();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const run = async () => {
    if (pwa.standalone) return navigate('/app');
    if (pwa.available) {
      if (await pwa.install()) {
        toast.success(t('SiagaAI berhasil dipasang 🎉', 'SiagaAI installed 🎉'), {
          description: t(
            'Buka dari layar utama atau daftar aplikasi.',
            'Open it from your home screen or app list.',
          ),
        });
        onInstalled?.();
      }
      return;
    }
    setOpen(true);
  };
  return (
    <>
      <Button {...props} onClick={run}>
        {pwa.standalone ? (
          <>
            <ArrowRight /> {openLabel ?? t('Buka Aplikasi', 'Open App')}
          </>
        ) : (
          (children ?? (
            <>
              <Download /> {t('Unduh Aplikasi', 'Download App')}
            </>
          ))
        )}
      </Button>
      <InstallDialog open={open} onOpenChange={setOpen} />
    </>
  );
}

export function InstallDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={t('Pasang SiagaAI di perangkatmu', 'Install SiagaAI on your device')}
        description={t(
          'Gratis, ringan, tanpa toko aplikasi — langsung dari browser.',
          'Free, lightweight, no app store — straight from your browser.',
        )}
        className="max-w-[560px]"
      >
        <InstallGuide onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

type GuideTab = 'android' | 'ios' | 'desktop';
const tabOf = (p: InstallPlatform): GuideTab =>
  p === 'ios' ? 'ios' : p.startsWith('android') || p === 'in-app' ? 'android' : 'desktop';

/** Full guide: native button when available + per-platform steps + QR to continue on a phone. */
export function InstallGuide({
  onDone,
  className,
  benefits = true,
}: {
  onDone?: () => void;
  className?: string;
  /** Hide the benefit tiles where the page already lists them. */
  benefits?: boolean;
}) {
  const pwa = useInstallPrompt();
  const [tab, setTab] = useState<GuideTab>(() => tabOf(pwa.platform));
  const url = `${window.location.origin}/unduh`;
  const mobile = isMobilePlatform(pwa.platform);

  if (pwa.installed)
    return (
      <div className={cn('text-center', className)}>
        <Ara pose="success" size={140} className="mx-auto" />
        <p className="mt-2 text-[17px] font-bold">{t('SiagaAI sudah terpasang', 'SiagaAI is installed')}</p>
        <p className="mx-auto mt-1 max-w-sm text-[13.5px] text-muted">
          {pwa.standalone
            ? t(
                'Kamu sedang memakai versi aplikasi. Semua fitur siap, termasuk mode offline.',
                'You are using the app version. Everything is ready, including offline mode.',
              )
            : t(
                'Buka SiagaAI dari layar utama atau daftar aplikasi di perangkatmu.',
                'Open SiagaAI from your home screen or app list.',
              )}
        </p>
        <Button className="mt-5" onClick={onDone} variant="secondary">
          <Check /> {t('Mengerti', 'Got it')}
        </Button>
      </div>
    );

  return (
    <div className={className}>
      {/* App card */}
      <div className="flex items-center gap-4 rounded-2xl border border-line bg-raised p-4">
        <img src="/icons/icon-192.png?v=2" alt="" className="size-14 shrink-0 rounded-[14px] shadow-soft" />
        <div className="min-w-0 flex-1">
          <p className="text-[16px] font-bold leading-tight">SiagaAI</p>
          <p className="mt-0.5 text-[12.5px] text-muted">Personal Disaster Intelligence</p>
          <p className="mt-2 flex flex-wrap gap-1.5">
            {[t('Gratis', 'Free'), t('Tanpa Play Store', 'No app store'), 'Offline'].map((x) => (
              <span
                key={x}
                className="rounded-full bg-surface px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-muted ring-1 ring-inset ring-line"
              >
                {x}
              </span>
            ))}
          </p>
        </div>
      </div>

      {pwa.available && (
        <Button
          size="lg"
          className="mt-4 w-full"
          onClick={async () => {
            if (await pwa.install()) {
              toast.success(t('SiagaAI berhasil dipasang 🎉', 'SiagaAI installed 🎉'));
              onDone?.();
            }
          }}
        >
          <Download /> {t('Pasang sekarang — 1 ketukan', 'Install now — one tap')}
        </Button>
      )}

      {pwa.platform === 'in-app' && <InAppNotice url={url} />}

      {/* Platform tabs */}
      <div className="mt-5">
        <p className="data-label">
          {pwa.available
            ? t('Atau pasang manual', 'Or install manually')
            : t('Cara memasang', 'How to install')}
        </p>
        <div
          role="tablist"
          className="mt-2 grid grid-cols-3 gap-1 rounded-xl border border-line bg-raised p-1"
        >
          {(
            [
              ['android', 'Android', Smartphone],
              ['ios', 'iPhone', Smartphone],
              ['desktop', t('Komputer', 'Computer'), Laptop],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              role="tab"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
              className={cn(
                'flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-[12.5px] font-semibold transition-colors',
                tab === key
                  ? 'bg-surface text-ink shadow-soft ring-1 ring-line'
                  : 'text-muted hover:text-ink',
              )}
            >
              <Icon className="size-3.5 shrink-0" aria-hidden />
              <span className="truncate">{label}</span>
            </button>
          ))}
        </div>
        <div role="tabpanel" className="mt-3">
          {tab === 'android' && <Steps steps={androidSteps(pwa.platform)} />}
          {tab === 'ios' && <Steps steps={iosSteps()} />}
          {tab === 'desktop' && <Steps steps={desktopSteps(pwa.platform)} />}
        </div>
      </div>

      {/* Continue on phone */}
      {!mobile && (
        <div className="mt-5 flex items-center gap-4 rounded-2xl border border-dashed border-line-strong p-4">
          <QrCode
            value={url}
            className="size-[104px] shrink-0 border border-line p-1"
            label={t('Kode QR untuk membuka SiagaAI di HP', 'QR code to open SiagaAI on a phone')}
          />
          <div className="min-w-0">
            <p className="text-[14px] font-bold">{t('Pasang di HP', 'Install on your phone')}</p>
            <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
              {t(
                'Pindai dengan kamera HP, lalu ketuk “Unduh Aplikasi”. Peringatan & rencana aksi selalu ada di saku.',
                'Scan with your phone camera, then tap “Download App”. Alerts & action plans always in your pocket.',
              )}
            </p>
            <CopyLink url={url} className="mt-2" />
          </div>
        </div>
      )}

      {benefits && (
        <ul className="mt-5 grid grid-cols-2 gap-2 text-[12.5px] sm:grid-cols-4">
          {(
            [
              [WifiOff, t('Jalan offline', 'Works offline')],
              [Zap, t('Buka instan', 'Opens instantly')],
              [BellRing, t('Notifikasi peringatan', 'Alert notifications')],
              [SquarePlus, t('Ikon di layar utama', 'Home-screen icon')],
            ] as const
          ).map(([Icon, label]) => (
            <li key={label} className="flex items-center gap-2 rounded-xl bg-raised px-3 py-2.5 font-medium">
              <Icon className="size-4 shrink-0 text-brand" aria-hidden /> {label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

interface Step {
  icon: ReactNode;
  text: ReactNode;
}

function Steps({ steps }: { steps: Step[] }) {
  return (
    <ol className="space-y-2">
      {steps.map((s, i) => (
        <li key={i} className="flex items-center gap-3 rounded-xl border border-line bg-surface px-3.5 py-3">
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand text-[12px] font-bold text-white">
            {i + 1}
          </span>
          <span className="min-w-0 flex-1 text-[13.5px] leading-snug">{s.text}</span>
          <span
            className="grid size-9 shrink-0 place-items-center rounded-lg bg-raised text-ink [&_svg]:size-[18px]"
            aria-hidden
          >
            {s.icon}
          </span>
        </li>
      ))}
    </ol>
  );
}

const B = ({ children }: { children: ReactNode }) => <b className="font-semibold text-ink">{children}</b>;

function androidSteps(p: InstallPlatform): Step[] {
  if (p === 'android-samsung')
    return [
      {
        icon: <Menu />,
        text: (
          <>
            {t('Ketuk menu', 'Tap the menu')} <B>☰</B> {t('di kanan bawah', 'at the bottom right')}
          </>
        ),
      },
      {
        icon: <Plus />,
        text: (
          <>
            {t('Pilih', 'Choose')} <B>{t('Tambahkan halaman ke', 'Add page to')}</B> →{' '}
            <B>{t('Layar Utama', 'Home screen')}</B>
          </>
        ),
      },
      {
        icon: <Check />,
        text: (
          <>
            {t('Ketuk', 'Tap')} <B>{t('Tambah', 'Add')}</B> —{' '}
            {t('ikon SiagaAI muncul di layar utama', 'the SiagaAI icon appears on your home screen')}
          </>
        ),
      },
    ];
  return [
    {
      icon: <EllipsisVertical />,
      text: (
        <>
          {t('Buka di', 'Open in')} <B>Chrome</B>, {t('ketuk menu', 'tap the menu')} <B>⋮</B>{' '}
          {t('di kanan atas', 'at the top right')}
        </>
      ),
    },
    {
      icon: <MonitorDown />,
      text: (
        <>
          {t('Pilih', 'Choose')} <B>{t('Instal aplikasi', 'Install app')}</B> {t('atau', 'or')}{' '}
          <B>{t('Tambahkan ke layar utama', 'Add to home screen')}</B>
        </>
      ),
    },
    {
      icon: <Check />,
      text: (
        <>
          {t('Ketuk', 'Tap')} <B>{t('Instal', 'Install')}</B> —{' '}
          {t('SiagaAI tampil seperti aplikasi biasa', 'SiagaAI shows up like a regular app')}
        </>
      ),
    },
  ];
}

function iosSteps(): Step[] {
  return [
    {
      icon: <Compass />,
      text: (
        <>
          {t('Di iPhone/iPad, buka halaman ini di', 'On iPhone/iPad, open this page in')} <B>Safari</B>{' '}
          {t('(atau Chrome di iOS 16.4+)', '(or Chrome on iOS 16.4+)')}
        </>
      ),
    },
    {
      icon: <Share />,
      text: (
        <>
          {t('Ketuk tombol', 'Tap the')} <B>{t('Bagikan', 'Share')}</B>{' '}
          {t('(kotak dengan panah ke atas)', 'button (square with an up arrow)')}
        </>
      ),
    },
    {
      icon: <SquarePlus />,
      text: (
        <>
          {t('Gulir & pilih', 'Scroll & choose')} <B>{t('Tambah ke Layar Utama', 'Add to Home Screen')}</B>,{' '}
          {t('lalu', 'then')} <B>{t('Tambah', 'Add')}</B>
        </>
      ),
    },
  ];
}

function desktopSteps(p: InstallPlatform): Step[] {
  if (p === 'desktop-safari')
    return [
      {
        icon: <Compass />,
        text: (
          <>
            {t('Di Safari (macOS Sonoma+), buka menu', 'In Safari (macOS Sonoma+), open the')}{' '}
            <B>{t('File', 'File')}</B> {t('', 'menu')}
          </>
        ),
      },
      {
        icon: <Plus />,
        text: (
          <>
            {t('Pilih', 'Choose')} <B>{t('Tambahkan ke Dock', 'Add to Dock')}</B>
          </>
        ),
      },
      {
        icon: <Check />,
        text: (
          <>
            {t('Klik', 'Click')} <B>{t('Tambah', 'Add')}</B> —{' '}
            {t('SiagaAI terbuka di jendelanya sendiri', 'SiagaAI opens in its own window')}
          </>
        ),
      },
    ];
  if (p === 'desktop-firefox' || p === 'desktop-other')
    return [
      {
        icon: <Compass />,
        text: (
          <>
            {t(
              'Browser ini belum mendukung pemasangan. Buka di',
              'This browser cannot install apps yet. Open in',
            )}{' '}
            <B>Chrome</B> {t('atau', 'or')} <B>Edge</B>
          </>
        ),
      },
      {
        icon: <MonitorDown />,
        text: (
          <>
            {t('Klik ikon', 'Click the')} <B>{t('Instal', 'Install')}</B>{' '}
            {t('di bilah alamat', 'icon in the address bar')}
          </>
        ),
      },
      {
        icon: <Smartphone />,
        text: (
          <>
            {t(
              'Atau pindai kode QR di bawah untuk memasang di HP',
              'Or scan the QR code below to install on your phone',
            )}
          </>
        ),
      },
    ];
  return [
    {
      icon: <MonitorDown />,
      text: (
        <>
          {t('Klik ikon', 'Click the')} <B>{t('Instal', 'Install')}</B>{' '}
          {t('di ujung kanan bilah alamat', 'icon at the right end of the address bar')}
        </>
      ),
    },
    {
      icon: <EllipsisVertical />,
      text: (
        <>
          {t('Atau buka menu', 'Or open the menu')} <B>⋮</B> → {t('cari', 'look for')}{' '}
          <B>{t('Instal SiagaAI', 'Install SiagaAI')}</B> {t('atau', 'or')}{' '}
          <B>{t('Instal halaman sebagai aplikasi', 'Install page as app')}</B>
        </>
      ),
    },
    {
      icon: <Check />,
      text: (
        <>
          {t('Klik', 'Click')} <B>{t('Instal', 'Install')}</B> —{' '}
          {t('SiagaAI ada di Start menu / Dock', 'SiagaAI lands in your Start menu / Dock')}
        </>
      ),
    },
  ];
}

function InAppNotice({ url }: { url: string }) {
  return (
    <div className="mt-4 rounded-2xl border border-[color:var(--risk-moderate)]/30 bg-[var(--risk-moderate-soft)] p-4 text-[13px] text-[var(--risk-moderate-text)]">
      <p className="flex items-center gap-2 font-bold">
        <ExternalLink className="size-4" /> {t('Buka di browser dulu', 'Open in a browser first')}
      </p>
      <p className="mt-1 leading-relaxed">
        {t(
          'Kamu membuka SiagaAI dari aplikasi lain (mis. WhatsApp/Instagram). Ketuk ⋮ lalu “Buka di browser”, atau salin tautan dan tempel di Chrome/Safari.',
          'You opened SiagaAI inside another app (e.g. WhatsApp/Instagram). Tap ⋮ then “Open in browser”, or copy the link into Chrome/Safari.',
        )}
      </p>
      <CopyLink url={url} className="mt-2" />
    </div>
  );
}

function CopyLink({ url, className }: { url: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          toast.error(t('Tidak bisa menyalin otomatis', 'Could not copy automatically'), {
            description: url,
          });
        }
      }}
      className={cn(
        'inline-flex max-w-full items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5 font-mono text-[11px] text-ink transition-colors hover:border-line-strong',
        className,
      )}
    >
      {copied ? (
        <Check className="size-3.5 shrink-0 text-risk-safe" />
      ) : (
        <Copy className="size-3.5 shrink-0" />
      )}
      <span className="truncate">
        {copied ? t('Tautan tersalin', 'Link copied') : url.replace(/^https?:\/\//, '')}
      </span>
    </button>
  );
}

/* ── In-app nudge ─────────────────────────────────────────────────────── */

/** Small, dismissible install card — appears after the user has spent a moment in the app. */
export function InstallPrompt() {
  const pwa = useInstallPrompt();
  const [ready, setReady] = useState(false);
  const [guide, setGuide] = useState(false);
  const [hidden, setHidden] = useState(() => {
    const at = Number(localStorage.getItem(SNOOZE_KEY) ?? 0);
    return Date.now() - at < SNOOZE_MS;
  });
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 20_000);
    return () => clearTimeout(timer);
  }, []);

  // Native prompt where supported; on iPhone/iPad (no prompt API) the card opens the picture guide.
  const eligible = pwa.available || (pwa.platform === 'ios' && !pwa.installed);
  const dismiss = () => {
    localStorage.setItem(SNOOZE_KEY, String(Date.now()));
    setHidden(true);
  };
  return (
    <>
      {eligible && !hidden && ready && !pwa.installed && (
        <div
          role="dialog"
          aria-label={t('Pasang SiagaAI', 'Install SiagaAI')}
          className="glass fixed bottom-[calc(5.5rem+var(--safe-bottom))] left-3 right-3 z-40 flex animate-sheet-up items-end gap-3 rounded-[18px] py-3 pl-2 pr-3 sm:left-auto sm:right-6 sm:w-[360px] md:bottom-[calc(6rem+var(--safe-bottom))]"
        >
          <Ara pose="run" size={72} className="-mb-1" />
          <div className="min-w-0 flex-1 pb-1">
            <p className="text-[14px] font-bold leading-tight">{t('Pasang SiagaAI', 'Install SiagaAI')}</p>
            <p className="mt-0.5 text-[12.5px] leading-snug text-muted">
              {t('Buka lebih cepat & tetap bisa dipakai offline.', 'Opens faster & keeps working offline.')}
            </p>
            <Button
              size="sm"
              className="mt-2.5"
              onClick={async () => {
                if (pwa.available) {
                  if (await pwa.install())
                    toast.success(t('SiagaAI berhasil dipasang 🎉', 'SiagaAI installed 🎉'));
                } else setGuide(true);
                dismiss();
              }}
            >
              <Download /> {pwa.available ? t('Instal', 'Install') : t('Lihat caranya', 'Show me how')}
            </Button>
          </div>
          <button
            onClick={dismiss}
            aria-label={t('Tutup', 'Close')}
            className="grid size-8 shrink-0 place-items-center self-start rounded-full text-subtle transition-colors hover:bg-surface hover:text-ink"
          >
            <X className="size-4" />
          </button>
        </div>
      )}
      <InstallDialog open={guide} onOpenChange={setGuide} />
    </>
  );
}
