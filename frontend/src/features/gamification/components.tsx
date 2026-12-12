import {
  ArrowRight,
  CalendarDays,
  Crown,
  Download,
  FileSpreadsheet,
  Gift,
  Info,
  LogIn,
  Megaphone,
  ScrollText,
  ShieldCheck,
  Trophy,
  Users,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge, Card, CardContent, CardHeader, CardTitle, Skeleton } from '@/components/ui/primitives';
import { Tip } from '@/components/ui/overlays';
import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import { t } from '@/lib/i18n';
import type { LeaderRow, MonthSummary, MyContribution } from '@/services/supabase/gamification';
import { useAuthStore, useProfileStore } from '@/stores';
import {
  badges,
  DAILY_REPORT_LIMIT,
  downloadBlob,
  isCurrentMonth,
  leaderboardCsv,
  levelFor,
  levels,
  monthKey,
  monthLabel,
  pointRules,
  renderCertificate,
  VERIFY_THRESHOLD,
} from './rules';
import { useLeaderboard, useMyContribution, type DataMode } from './use-gamification';

export const MEDAL = ['#C9A227', '#9AA3AD', '#B87333'];
const NO_CONTRIBUTION: MyContribution = {
  pointsTotal: 0,
  pointsMonth: 0,
  rankMonth: null,
  verified: 0,
  pending: 0,
  rejected: 0,
  validations: 0,
  photoVerified: 0,
  firstReports: 0,
  monthsTop3: 0,
  bestRank: null,
};
const initial = (n: string) => n.trim().charAt(0).toUpperCase() || '?';

export const SampleTag = () => (
  <span className="ml-1 inline-flex rounded-full bg-neutral-100 px-1.5 py-px align-middle font-mono text-[9.5px] font-semibold uppercase tracking-[0.06em] text-subtle ring-1 ring-inset ring-line">
    {t('contoh', 'sample')}
  </span>
);

/* ── Example notice ───────────────────────────────────────────────────── */

export function ExampleNotice({ className }: { className?: string }) {
  return (
    <p
      className={cn(
        'flex items-start gap-2 rounded-xl border border-dashed border-line-strong bg-raised px-3.5 py-2.5 text-[12.5px] text-muted',
        className,
      )}
    >
      <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
      {t(
        'Data CONTOH — papan peringkat asli aktif setelah server verifikasi diaktifkan & warga mulai mengirim laporan terverifikasi.',
        'SAMPLE data — the real leaderboard activates once server verification is enabled & residents send verified reports.',
      )}
    </p>
  );
}

/* ── Level ring ───────────────────────────────────────────────────────── */

export function LevelRing({ points, size = 120 }: { points: number; size?: number }) {
  const { current, progress } = levelFor(points);
  const r = size / 2 - 8;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-line)" strokeWidth={8} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={current.color}
          strokeWidth={8}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - progress)}
          className="transition-[stroke-dashoffset] duration-700"
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <p className="display-metric text-[28px] leading-none">{formatNumber(points)}</p>
          <p className="telemetry mt-1">{t('poin', 'pts')}</p>
        </div>
      </div>
    </div>
  );
}

/* ── My contribution ──────────────────────────────────────────────────── */

export function MyContributionCard({ className }: { className?: string }) {
  const user = useAuthStore((s) => s.user);
  const q = useMyContribution();
  const cloud = user?.backend === 'supabase';
  const m = q.data?.data ?? null;
  const total = m?.pointsTotal ?? 0;
  const lv = levelFor(total);

  return (
    <Card className={cn('relative overflow-hidden', className)}>
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-28 opacity-[0.10]"
        style={{ background: `linear-gradient(180deg, ${lv.current.color}, transparent)` }}
        aria-hidden
      />
      <CardHeader className="relative">
        <div>
          <CardTitle>{t('Kontribusimu', 'Your contribution')}</CardTitle>
          <p className="mt-1 text-[12.5px] text-muted">
            {cloud ? user.name : t('Masuk untuk mengumpulkan poin', 'Sign in to collect points')}
          </p>
        </div>
        <Badge size="md" style={{ background: `${lv.current.color}1f`, color: lv.current.color }}>
          {lv.current.name}
        </Badge>
      </CardHeader>
      <CardContent className="relative">
        {!cloud ? (
          <div className="space-y-4">
            <p className="text-[13.5px] leading-relaxed text-neutral-700">
              {t(
                'Poin dihitung di server dari laporan yang benar-benar terverifikasi, jadi butuh akun cloud. Laporanmu di perangkat ini tetap tersimpan.',
                'Points are computed on the server from genuinely verified reports, so a cloud account is needed. Reports on this device stay saved.',
              )}
            </p>
            <ol className="grid grid-cols-3 gap-2 text-center">
              {[
                [Megaphone, t('Kirim laporan', 'Send a report')],
                [ShieldCheck, t('3 warga konfirmasi', '3 residents confirm')],
                [Trophy, t('+50 poin', '+50 points')],
              ].map(([Icon, label], i) => {
                const I = Icon as typeof Trophy;
                return (
                  <li key={i} className="rounded-xl bg-raised px-2 py-3">
                    <I className="mx-auto size-5 text-brand" aria-hidden />
                    <span className="mt-1.5 block text-[12px] font-semibold leading-tight">{label as string}</span>
                  </li>
                );
              })}
            </ol>
            <div className="flex flex-wrap gap-2">
              <Button asChild>
                <Link to="/auth">
                  <LogIn /> {t('Masuk / Daftar', 'Sign in / Register')}
                </Link>
              </Button>
              <Button asChild variant="secondary">
                <Link to="/app/community">
                  <Megaphone /> {t('Lihat laporan warga', 'See community reports')}
                </Link>
              </Button>
            </div>
          </div>
        ) : q.isLoading ? (
          <Skeleton className="h-40" />
        ) : (
          <>
            <div className="flex items-center gap-5">
              <LevelRing points={total} />
              <dl className="grid flex-1 grid-cols-2 gap-x-4 gap-y-3">
                <Stat label={t('Bulan ini', 'This month')} value={formatNumber(m?.pointsMonth ?? 0)} />
                <Stat label={t('Peringkat', 'Rank')} value={m?.rankMonth ? `#${m.rankMonth}` : '–'} />
                <Stat label={t('Terverifikasi', 'Verified')} value={String(m?.verified ?? 0)} tone="#208A61" />
                <Stat label={t('Menunggu', 'Pending')} value={String(m?.pending ?? 0)} tone="#D99A22" />
              </dl>
            </div>
            <div className="mt-5">
              <div className="flex justify-between text-[12px] text-muted">
                <span>{lv.current.name}</span>
                <span>
                  {lv.next
                    ? t(`${lv.next.min - total} poin lagi → ${lv.next.name}`, `${lv.next.min - total} pts to ${lv.next.name}`)
                    : t('Level tertinggi 🎉', 'Top level 🎉')}
                </span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-neutral-100" role="progressbar" aria-valuenow={Math.round(lv.progress * 100)} aria-valuemin={0} aria-valuemax={100}>
                <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${lv.progress * 100}%`, background: lv.current.color }} />
              </div>
            </div>
            <p className="mt-4 text-[12.5px] text-muted">
              {t(
                `${m?.validations ?? 0} validasi akurat · ${m?.rejected ?? 0} laporan ditolak`,
                `${m?.validations ?? 0} accurate validations · ${m?.rejected ?? 0} rejected reports`,
              )}
            </p>
            <Button asChild className="mt-4 w-full">
              <Link to="/app/community">
                <Megaphone /> {t('Kirim laporan & kumpulkan poin', 'Send a report & earn points')}
              </Link>
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div>
      <dt className="telemetry">{label}</dt>
      <dd className="display-metric mt-1 text-[24px]" style={tone ? { color: tone } : undefined}>
        {value}
      </dd>
    </div>
  );
}

/* ── Month picker ─────────────────────────────────────────────────────── */

export function MonthPicker({ value, onChange, count = 6 }: { value: string; onChange: (m: string) => void; count?: number }) {
  return (
    <div className="scrollbar-none -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1" role="radiogroup" aria-label={t('Pilih bulan', 'Choose month')}>
      {Array.from({ length: count }, (_, i) => monthKey(i)).map((k) => (
        <button
          key={k}
          type="button"
          role="radio"
          aria-checked={value === k}
          onClick={() => onChange(k)}
          className={cn(
            'shrink-0 rounded-full border px-3 py-1.5 text-[12.5px] font-semibold transition-colors',
            value === k ? 'border-inverse bg-inverse text-on-inverse' : 'border-line bg-surface text-neutral-700 hover:border-line-strong',
          )}
        >
          {isCurrentMonth(k) ? t('Bulan ini', 'This month') : monthLabel(k, 'short')}
        </button>
      ))}
    </div>
  );
}

/* ── Podium & list ────────────────────────────────────────────────────── */

export function Podium({ rows }: { rows: LeaderRow[] }) {
  const order = [rows[1], rows[0], rows[2]];
  const heights = ['h-24', 'h-32', 'h-20'];
  const place = [1, 0, 2];
  return (
    <div className="grid grid-cols-3 items-end gap-2 sm:gap-4" aria-label={t('Tiga besar', 'Top three')}>
      {order.map((r, i) => {
        const p = place[i];
        if (!r) return <div key={i} />;
        return (
          <div key={r.rank + r.name} className="flex min-w-0 flex-col items-center text-center">
            {p === 0 && <Crown className="mb-1 size-6" style={{ color: MEDAL[0] }} aria-hidden />}
            <span
              className={cn(
                'grid place-items-center rounded-full border-4 bg-surface font-extrabold shadow-soft',
                p === 0 ? 'size-16 text-[22px]' : 'size-13 text-[18px]',
                r.isMe && 'ring-4 ring-brand/25',
              )}
              style={{ borderColor: MEDAL[p] }}
              aria-hidden
            >
              {initial(r.name)}
            </span>
            <p className="mt-2 w-full truncate text-[13.5px] font-bold">
              {r.name}
              {r.isMe && <span className="text-brand"> · {t('Kamu', 'You')}</span>}
            </p>
            {r.sample && <SampleTag />}
            <p className="font-mono text-[12px] font-semibold text-muted">{formatNumber(r.points)} {t('poin', 'pts')}</p>
            <div
              className={cn('mt-2 grid w-full place-items-center rounded-t-xl font-mono text-[22px] font-extrabold text-white', heights[i])}
              style={{ background: `linear-gradient(180deg, ${MEDAL[p]}, ${MEDAL[p]}cc)` }}
            >
              {p + 1}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function RankList({ rows, start = 3 }: { rows: LeaderRow[]; start?: number }) {
  const list = rows.slice(start);
  if (!list.length) return null;
  return (
    <ol className="divide-y divide-line">
      {list.map((r) => (
        <li key={r.rank + r.name} className={cn('flex items-center gap-3 px-1 py-2.5', r.isMe && '-mx-2 rounded-xl bg-brand-soft px-3')}>
          <span className="w-7 shrink-0 text-center font-mono text-[13px] font-bold text-subtle">{r.rank}</span>
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-raised text-[13px] font-bold ring-1 ring-line" aria-hidden>
            {initial(r.name)}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[14px] font-semibold">
              {r.name}
              {r.isMe && <span className="text-brand"> · {t('Kamu', 'You')}</span>}
              {r.sample && <SampleTag />}
            </span>
            <span className="block text-[11.5px] text-muted">
              {t(`${r.verified} terverifikasi · ${r.validations} validasi`, `${r.verified} verified · ${r.validations} validations`)}
            </span>
          </span>
          <span className="font-mono text-[14px] font-bold">{formatNumber(r.points)}</span>
        </li>
      ))}
    </ol>
  );
}

/* ── Monthly history (Hall of Fame) ───────────────────────────────────── */

export function HistoryList({ rows, mode }: { rows: MonthSummary[]; mode: DataMode }) {
  const active = rows.filter((r) => r.participants > 0 || isCurrentMonth(r.month));
  const best = Math.max(0, ...rows.map((r) => r.topPoints));
  if (!active.length)
    return <p className="py-6 text-center text-[13px] text-muted">{t('Belum ada riwayat bulan sebelumnya.', 'No previous months yet.')}</p>;
  return (
    <ol className="space-y-2.5">
      {active.map((r) => (
        <li key={r.month} className="rounded-2xl border border-line bg-surface p-3.5 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-2 text-[14.5px] font-bold">
              <CalendarDays className="size-4 text-brand" aria-hidden />
              {monthLabel(r.month)}
              {isCurrentMonth(r.month) && <Badge variant="info">{t('berjalan', 'in progress')}</Badge>}
            </p>
            <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-subtle">
              {t(`${r.participants} kontributor · ${r.verifiedReports} laporan`, `${r.participants} contributors · ${r.verifiedReports} reports`)}
            </span>
          </div>
          {r.champion ? (
            <div className="mt-3 grid gap-2 sm:grid-cols-[1.3fr_1fr]">
              <div className="flex items-center gap-3 rounded-xl px-3 py-2.5" style={{ background: `${MEDAL[0]}1a` }}>
                <Crown className="size-5 shrink-0" style={{ color: MEDAL[0] }} aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-bold">
                    {r.champion}
                    {r.sample && <SampleTag />}
                  </span>
                  <span className="block text-[11.5px] text-muted">{t('Juara bulan ini', 'Monthly champion')}</span>
                </span>
                <span className="text-right">
                  <span className="block font-mono text-[15px] font-extrabold">{formatNumber(r.topPoints)}</span>
                  <span className="block text-[10.5px] text-muted">
                    {r.topPoints === best && best > 0 ? t('rekor tertinggi', 'all-time high') : t('poin tertinggi', 'top points')}
                  </span>
                </span>
              </div>
              <div className="flex flex-col justify-center gap-1 text-[12.5px]">
                {[r.runnerUp, r.third].map((n, i) =>
                  n ? (
                    <span key={i} className="flex items-center gap-2">
                      <span className="size-2.5 rounded-full" style={{ background: MEDAL[i + 1] }} />
                      <span className="font-semibold">#{i + 2}</span> {n}
                    </span>
                  ) : null,
                )}
                {r.myRank && (
                  <span className="mt-0.5 font-semibold text-brand">
                    {t(`Kamu #${r.myRank} · ${r.myPoints} poin`, `You #${r.myRank} · ${r.myPoints} pts`)}
                  </span>
                )}
              </div>
            </div>
          ) : (
            <p className="mt-2 text-[12.5px] text-muted">{t('Belum ada laporan terverifikasi.', 'No verified reports yet.')}</p>
          )}
        </li>
      ))}
      {mode === 'example' && <ExampleNotice />}
    </ol>
  );
}

/* ── Badges ───────────────────────────────────────────────────────────── */

export function BadgeGrid({ me }: { me: MyContribution | null }) {
  return (
    <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
      {badges().map((b) => {
        const earned = me ? b.earned(me) : false;
        const [v, max] = b.progress(me ?? NO_CONTRIBUTION);
        return (
          <li key={b.id}>
            <Tip content={b.description}>
              <div
                className={cn(
                  'flex h-full flex-col items-center rounded-2xl border p-3 text-center transition-colors',
                  earned ? 'border-transparent bg-brand-soft' : 'border-line bg-surface',
                )}
                tabIndex={0}
                aria-label={`${b.name}: ${b.description}${earned ? ` — ${t('diraih', 'earned')}` : ''}`}
              >
                <span
                  className={cn('grid size-11 place-items-center rounded-full', earned ? 'bg-brand text-white' : 'bg-neutral-100 text-neutral-400')}
                  aria-hidden
                >
                  <b.icon className="size-5" />
                </span>
                <span className={cn('mt-2 text-[12.5px] font-bold leading-tight', !earned && 'text-muted')}>{b.name}</span>
                <span className="mt-1 font-mono text-[10.5px] text-subtle">{earned ? t('DIRAIH', 'EARNED') : `${v}/${max}`}</span>
              </div>
            </Tip>
          </li>
        );
      })}
    </ul>
  );
}

/* ── Rules ────────────────────────────────────────────────────────────── */

export function RulesCard({ className }: { className?: string }) {
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ScrollText className="size-4 text-brand" /> {t('Cara mendapat poin', 'How to earn points')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="divide-y divide-line">
          {pointRules().map((r) => (
            <li key={r.label} className="flex items-center gap-3 py-2.5">
              <span
                className={cn(
                  'grid h-8 min-w-14 place-items-center rounded-lg px-2 font-mono text-[13px] font-extrabold',
                  r.points > 0 ? 'bg-[var(--risk-safe-soft)] text-[var(--risk-safe-text)]' : 'bg-[var(--risk-critical-soft)] text-[var(--risk-critical-text)]',
                )}
              >
                {r.points > 0 ? `+${r.points}` : r.points}
              </span>
              <span className="min-w-0">
                <span className="block text-[13.5px] font-semibold">{r.label}</span>
                <span className="block text-[12px] text-muted">{r.detail}</span>
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-4 rounded-xl bg-raised p-3.5 text-[12.5px] leading-relaxed text-muted">
          <p className="mb-1.5 flex items-center gap-1.5 font-bold text-ink">
            <ShieldCheck className="size-4 text-risk-safe" /> {t('Adil & anti-curang', 'Fair play')}
          </p>
          {t(
            `Poin dihitung di server, bukan di HP. Laporan terverifikasi bila dikonfirmasi ≥${VERIFY_THRESHOLD} warga lain atau petugas. Satu suara per orang, tidak bisa memverifikasi laporan sendiri, maksimal ${DAILY_REPORT_LIMIT} laporan per hari.`,
            `Points are computed on the server, not the phone. A report is verified once ≥${VERIFY_THRESHOLD} other residents or an officer confirm it. One vote per person, no voting on your own report, at most ${DAILY_REPORT_LIMIT} reports a day.`,
          )}
        </div>
        <div className="mt-4">
          <p className="data-label mb-2">{t('Level', 'Levels')}</p>
          <div className="flex flex-wrap gap-1.5">
            {levels().map((l) => (
              <span key={l.min} className="rounded-full px-2.5 py-1 text-[11.5px] font-semibold" style={{ background: `${l.color}1a`, color: l.color }}>
                {l.name} · {l.min}+
              </span>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/* ── Rewards ──────────────────────────────────────────────────────────── */

export function RewardsCard({
  history,
  mode,
  className,
}: {
  history: MonthSummary[];
  mode: DataMode;
  className?: string;
}) {
  const user = useAuthStore((s) => s.user);
  const displayName = useProfileStore((s) => s.profile.displayName);
  const [busy, setBusy] = useState<string | null>(null);
  // Certificates are for months that have ended, where the user finished in the top 3.
  const wins = history.filter((h) => !isCurrentMonth(h.month) && h.myRank != null && h.myRank <= 3);
  const lastMonth = monthKey(1);
  const lb = useLeaderboard(lastMonth);

  const cert = async (key: string, rank: number, month: string, points: number, verified?: number, example = false) => {
    setBusy(key);
    try {
      const name = example ? 'Nama Relawan' : displayName || user?.name || 'Relawan';
      const blob = await renderCertificate({ name, rank, month, points, verified, example });
      downloadBlob(blob, `sertifikat-siagaai-${month.slice(0, 7)}${example ? '-contoh' : ''}.png`);
      toast.success(t('Sertifikat diunduh', 'Certificate downloaded'));
    } catch {
      toast.error(t('Sertifikat gagal dibuat', 'Could not create the certificate'));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Card className={cn('overflow-hidden', className)}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Gift className="size-4 text-brand" /> {t('Apresiasi & hadiah', 'Appreciation & rewards')}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <ol className="grid grid-cols-3 gap-2">
          {[
            [t('Juara 1', '1st'), t('Sertifikat emas', 'Gold certificate')],
            [t('Juara 2', '2nd'), t('Sertifikat perak', 'Silver certificate')],
            [t('Juara 3', '3rd'), t('Sertifikat perunggu', 'Bronze certificate')],
          ].map(([title, sub], i) => (
            <li key={title} className="rounded-xl p-3 text-center" style={{ background: `${MEDAL[i]}1a` }}>
              <Trophy className="mx-auto size-5" style={{ color: MEDAL[i] }} aria-hidden />
              <p className="mt-1.5 text-[13px] font-bold">{title}</p>
              <p className="text-[11px] leading-snug text-muted">{sub}</p>
            </li>
          ))}
        </ol>
        <p className="text-[13px] leading-relaxed text-neutral-700">
          {t(
            'Setiap akhir bulan, 3 kontributor teratas mendapat sertifikat digital & diusulkan ke pemerintah daerah / BPBD dan mitra untuk program apresiasi relawan data.',
            'At the end of each month, the top 3 contributors receive a digital certificate & are nominated to local government / BPBD and partners for volunteer appreciation programmes.',
          )}
        </p>

        {wins.length > 0 ? (
          <div className="space-y-2">
            {wins.map((w) => (
              <Button
                key={w.month}
                className="w-full"
                disabled={busy === w.month}
                onClick={() => cert(w.month, w.myRank!, w.month, w.myPoints ?? 0)}
              >
                <Download /> {t(`Unduh sertifikat ${monthLabel(w.month)} (#${w.myRank})`, `Download ${monthLabel(w.month)} certificate (#${w.myRank})`)}
              </Button>
            ))}
          </div>
        ) : (
          <Button variant="secondary" className="w-full" disabled={busy === 'ex'} onClick={() => cert('ex', 1, lastMonth, 420, 7, true)}>
            <Download /> {t('Lihat contoh sertifikat', 'See a sample certificate')}
          </Button>
        )}

        <div className="rounded-xl border border-dashed border-line-strong p-3.5">
          <p className="flex items-center gap-1.5 text-[13px] font-bold">
            <Users className="size-4 text-brand" /> {t('Untuk pemerintah & mitra', 'For government & partners')}
          </p>
          <p className="mt-1 text-[12px] leading-relaxed text-muted">
            {t(
              'Unduh rekap peringkat bulan lalu (data publik: nama singkat, poin, jumlah laporan terverifikasi) untuk menyalurkan apresiasi. Data contoh tidak ikut.',
              "Download last month's ranking (public data: short name, points, verified reports) to hand out appreciation. Sample entries are excluded.",
            )}
          </p>
          <Button
            size="sm"
            variant="secondary"
            className="mt-2.5"
            disabled={!lb.data?.rows.some((r) => !r.sample)}
            onClick={() => {
              const rows = lb.data?.rows ?? [];
              downloadBlob(new Blob([leaderboardCsv(lastMonth, rows)], { type: 'text/csv;charset=utf-8' }), `peringkat-siagaai-${lastMonth.slice(0, 7)}${mode === 'example' ? '-contoh' : ''}.csv`);
            }}
          >
            <FileSpreadsheet /> {t(`Rekap ${monthLabel(lastMonth)} (CSV)`, `${monthLabel(lastMonth)} ranking (CSV)`)}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

/* ── Dashboard widget ─────────────────────────────────────────────────── */

export function LeaderboardWidget({ className }: { className?: string }) {
  const lb = useLeaderboard();
  const me = useMyContribution();
  const rows = lb.data?.rows ?? [];
  const mine = me.data?.data;
  return (
    <Card className={cn('relative overflow-hidden', className)}>
      <div className="flex items-start justify-between gap-3 px-5 pb-2 pt-5 sm:px-6">
        <div>
          <p className="flex items-center gap-2 text-[15px] font-bold tracking-[-0.01em]">
            <Trophy className="size-4 text-brand" /> {t('Peringkat Relawan', 'Volunteer Leaderboard')}
          </p>
          <p className="mt-0.5 text-[12.5px] text-muted">
            {monthLabel(monthKey(0))}
            {lb.data?.mode === 'example' && ` · ${t('contoh', 'sample')}`}
          </p>
        </div>
        {mine && (
          <span className="text-right">
            <span className="display-metric block text-[22px]">{formatNumber(mine.pointsMonth)}</span>
            <span className="telemetry">{mine.rankMonth ? `#${mine.rankMonth} · ` : ''}{t('poinmu', 'your pts')}</span>
          </span>
        )}
      </div>
      <div className="px-5 pb-5 sm:px-6">
        {lb.isLoading ? (
          <Skeleton className="h-28" />
        ) : rows.length === 0 ? (
          <p className="py-3 text-[13px] text-muted">
            {t('Belum ada laporan terverifikasi bulan ini — jadilah yang pertama!', 'No verified reports this month yet — be the first!')}
          </p>
        ) : (
          <ol className="space-y-2">
            {rows.slice(0, 3).map((r, i) => (
              <li key={r.rank + r.name} className="flex items-center gap-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-full text-[12px] font-extrabold text-white" style={{ background: MEDAL[i] }}>
                  {r.rank}
                </span>
                <span className="min-w-0 flex-1 truncate text-[13.5px] font-semibold">
                  {r.name}
                  {r.isMe && <span className="text-brand"> · {t('Kamu', 'You')}</span>}
                  {r.sample && <SampleTag />}
                </span>
                <span className="font-mono text-[13px] font-bold">{formatNumber(r.points)}</span>
              </li>
            ))}
          </ol>
        )}
        <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3">
          <span className="text-[12.5px] text-muted">{t('+50 poin per laporan terverifikasi', '+50 pts per verified report')}</span>
          <Button asChild size="sm" variant="secondary">
            <Link to="/app/leaderboard">
              {t('Lihat', 'View')} <ArrowRight />
            </Link>
          </Button>
        </div>
      </div>
    </Card>
  );
}

export function SectionTitleRow({ icon, title, children }: { icon: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <h2 className="flex items-center gap-2 text-[18px] font-bold tracking-[-0.02em] [&_svg]:size-5 [&_svg]:text-brand">
        {icon}
        {title}
      </h2>
      {children}
    </div>
  );
}
