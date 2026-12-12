/**
 * Gamification rules shown to users. The authoritative computation lives in SQL
 * (20261212000000_gamification.sql); these constants must stay in sync with it.
 */
import type { LucideIcon } from 'lucide-react';
import { Award, BadgeCheck, Camera, Crown, Eye, Medal, ShieldCheck, Zap } from 'lucide-react';
import type { LeaderRow, MonthSummary, MyContribution } from '@/services/supabase/gamification';
import { getLang, t } from '@/lib/i18n';

export const POINTS = {
  verified: 50,
  photo: 10,
  first: 15,
  vote: 5,
  rejected: -20,
} as const;

export const VERIFY_THRESHOLD = 3;
export const DAILY_REPORT_LIMIT = 10;

export const pointRules = () => [
  { points: POINTS.verified, label: t('Laporan terverifikasi', 'Verified report'), detail: t('Dikonfirmasi ≥3 warga lain atau petugas', 'Confirmed by ≥3 other residents or an officer') },
  { points: POINTS.photo, label: t('Bonus foto bukti', 'Photo evidence bonus'), detail: t('Laporan terverifikasi yang menyertakan foto', 'A verified report that includes a photo') },
  { points: POINTS.first, label: t('Pelapor pertama', 'First reporter'), detail: t('Laporan pertama untuk bahaya itu di radius ±5 km dalam 6 jam', 'First report of that hazard within ±5 km in 6 hours') },
  { points: POINTS.vote, label: t('Validasi akurat', 'Accurate validation'), detail: t('Konfirmasi/sanggahanmu sesuai hasil verifikasi akhir', 'Your confirm/dispute matched the final outcome') },
  { points: POINTS.rejected, label: t('Laporan ditolak', 'Rejected report'), detail: t('Disanggah ≥3 warga — laporan tidak akurat', 'Disputed by ≥3 residents — inaccurate report') },
];

/* ── Levels ───────────────────────────────────────────────────────────── */

export interface Level {
  min: number;
  name: string;
  color: string;
}
export const levels = (): Level[] => [
  { min: 0, name: t('Pengamat', 'Observer'), color: '#8A8984' },
  { min: 100, name: t('Relawan Data', 'Data Volunteer'), color: '#3478C6' },
  { min: 300, name: t('Penjaga Siaga', 'Siaga Guardian'), color: '#208A61' },
  { min: 750, name: t('Pahlawan Siaga', 'Siaga Hero'), color: '#D9822B' },
  { min: 1500, name: t('Legenda Nusantara', 'Nusantara Legend'), color: '#D71920' },
];

export function levelFor(points: number) {
  const list = levels();
  let idx = 0;
  list.forEach((l, i) => points >= l.min && (idx = i));
  const current = list[idx];
  const next = list[idx + 1] ?? null;
  const progress = next ? (points - current.min) / (next.min - current.min) : 1;
  return { current, next, index: idx, progress: Math.max(0, Math.min(1, progress)) };
}

/* ── Badges ───────────────────────────────────────────────────────────── */

export interface BadgeDef {
  id: string;
  icon: LucideIcon;
  name: string;
  description: string;
  earned: (m: MyContribution) => boolean;
  progress: (m: MyContribution) => [number, number];
}
export const badges = (): BadgeDef[] => [
  {
    id: 'first',
    icon: BadgeCheck,
    name: t('Laporan Pertama', 'First Report'),
    description: t('1 laporan terverifikasi', '1 verified report'),
    earned: (m) => m.verified >= 1,
    progress: (m) => [Math.min(m.verified, 1), 1],
  },
  {
    id: 'five',
    icon: ShieldCheck,
    name: t('Pelapor Tepercaya', 'Trusted Reporter'),
    description: t('5 laporan terverifikasi', '5 verified reports'),
    earned: (m) => m.verified >= 5,
    progress: (m) => [Math.min(m.verified, 5), 5],
  },
  {
    id: 'photo',
    icon: Camera,
    name: t('Bukti Visual', 'Visual Proof'),
    description: t('3 laporan terverifikasi dengan foto', '3 verified reports with a photo'),
    earned: (m) => m.photoVerified >= 3,
    progress: (m) => [Math.min(m.photoVerified, 3), 3],
  },
  {
    id: 'fast',
    icon: Zap,
    name: t('Pelapor Tercepat', 'Fastest Reporter'),
    description: t('Jadi pelapor pertama sebuah kejadian', 'Be the first to report an event'),
    earned: (m) => m.firstReports >= 1,
    progress: (m) => [Math.min(m.firstReports, 1), 1],
  },
  {
    id: 'validator',
    icon: Eye,
    name: t('Validator Jeli', 'Sharp Validator'),
    description: t('10 validasi akurat', '10 accurate validations'),
    earned: (m) => m.validations >= 10,
    progress: (m) => [Math.min(m.validations, 10), 10],
  },
  {
    id: 'accurate',
    icon: Award,
    name: t('Selalu Akurat', 'Always Accurate'),
    description: t('5 terverifikasi tanpa satu pun ditolak', '5 verified with none rejected'),
    earned: (m) => m.verified >= 5 && m.rejected === 0,
    progress: (m) => [m.rejected ? 0 : Math.min(m.verified, 5), 5],
  },
  {
    id: 'podium',
    icon: Medal,
    name: t('Juara Bulanan', 'Monthly Podium'),
    description: t('Masuk 3 besar dalam sebulan', 'Finish top 3 in a month'),
    earned: (m) => m.monthsTop3 >= 1,
    progress: (m) => [Math.min(m.monthsTop3, 1), 1],
  },
  {
    id: 'champion',
    icon: Crown,
    name: t('Juara Satu', 'Number One'),
    description: t('Peringkat #1 dalam sebulan', 'Rank #1 in a month'),
    earned: (m) => m.bestRank === 1,
    progress: (m) => [m.bestRank === 1 ? 1 : 0, 1],
  },
];

/* ── Months ───────────────────────────────────────────────────────────── */

/** YYYY-MM-01 for the month `offset` months before the current one. */
export function monthKey(offset = 0, from = new Date()) {
  const d = new Date(from.getFullYear(), from.getMonth() - offset, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
}
export const monthLabel = (key: string, style: 'long' | 'short' = 'long') =>
  new Intl.DateTimeFormat(getLang() === 'en' ? 'en-GB' : 'id-ID', { month: style, year: 'numeric' }).format(
    new Date(`${key}T00:00:00`),
  );
export const isCurrentMonth = (key: string) => key === monthKey(0);

/* ── Clearly-labelled examples (shown only until real data exists) ───── */

const EX = ['Rina K.', 'Budi S.', 'Sari W.', 'Dimas P.', 'Ayu L.', 'Fajar N.', 'Maya R.', 'Yusuf H.'];

export function exampleLeaderboard(seed = 0): LeaderRow[] {
  const base = [420, 365, 310, 240, 185, 140, 95, 60];
  // Rotate who leads each month so the sample history looks like a real competition.
  const names = EX.map((_, i) => EX[(i + seed * 3) % EX.length]);
  return names.map((name, i) => {
    const points = Math.max(20, base[i] - ((seed * 37 + i * 13) % 60));
    return { rank: 0, name, points, verified: Math.floor(points / 60), validations: Math.floor(points / 25), isMe: false };
  })
    .sort((a, b) => b.points - a.points)
    .map((r, i) => ({ ...r, rank: i + 1 }));
}

export function exampleHistory(months = 6): MonthSummary[] {
  return Array.from({ length: months }, (_, i) => {
    const lb = exampleLeaderboard(i);
    return {
      month: monthKey(i),
      participants: 18 + ((i * 7) % 15),
      totalPoints: lb.reduce((s, r) => s + r.points, 0) + 600,
      verifiedReports: 22 + ((i * 5) % 17),
      topPoints: lb[0].points,
      champion: lb[0].name,
      runnerUp: lb[1].name,
      third: lb[2].name,
      myRank: null,
      myPoints: null,
    };
  });
}

/* ── Exports for partners (public data only) ─────────────────────────── */

export function leaderboardCsv(month: string, rows: LeaderRow[]) {
  const head = ['month', 'rank', 'name', 'points', 'verified_reports', 'accurate_validations'];
  // Partner exports contain real residents only — seeded samples are never eligible for rewards.
  const lines = rows.filter((r) => !r.sample).map((r) => [month.slice(0, 7), r.rank, `"${r.name.replace(/"/g, '""')}"`, r.points, r.verified, r.validations].join(','));
  return [head.join(','), ...lines].join('\n');
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/* ── Appreciation certificate (rendered on the device) ───────────────── */

export async function renderCertificate(opts: {
  name: string;
  rank: number;
  month: string;
  points: number;
  verified?: number;
  example?: boolean;
}): Promise<Blob> {
  const W = 1600;
  const H = 1130;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  const medal = opts.rank === 1 ? '#C9A227' : opts.rank === 2 ? '#9AA3AD' : '#B87333';
  await document.fonts?.ready;
  const font = (w: number, s: number) => `${w} ${s}px "Plus Jakarta Sans Variable", "Plus Jakarta Sans", system-ui, sans-serif`;

  // Paper & frame
  g.fillStyle = '#FBFAF7';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#D71920';
  g.fillRect(0, 0, W, 18);
  g.fillRect(0, H - 18, W, 18);
  g.strokeStyle = '#E6E4DE';
  g.lineWidth = 3;
  g.strokeRect(48, 58, W - 96, H - 116);
  g.strokeStyle = medal;
  g.lineWidth = 2;
  g.strokeRect(62, 72, W - 124, H - 144);

  // Logo
  try {
    const img = new Image();
    img.src = '/icons/icon-192.png?v=2';
    await img.decode();
    g.drawImage(img, W / 2 - 48, 110, 96, 96);
  } catch {
    /* logo optional */
  }
  g.textAlign = 'center';
  g.fillStyle = '#171717';
  g.font = font(800, 30);
  g.fillText('SiagaAI', W / 2, 250);

  g.fillStyle = '#D71920';
  g.font = font(700, 22);
  g.fillText(t('SERTIFIKAT APRESIASI', 'CERTIFICATE OF APPRECIATION'), W / 2, 330);
  g.fillStyle = '#171717';
  g.font = font(800, 58);
  g.fillText(t('Relawan Data Siaga', 'Siaga Data Volunteer'), W / 2, 405);

  g.fillStyle = '#6B6A66';
  g.font = font(500, 26);
  g.fillText(t('Diberikan kepada', 'Presented to'), W / 2, 490);
  g.fillStyle = '#171717';
  g.font = font(800, 72);
  g.fillText(opts.name.slice(0, 32), W / 2, 580);
  g.strokeStyle = '#D4D2CC';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(W / 2 - 380, 612);
  g.lineTo(W / 2 + 380, 612);
  g.stroke();

  // Medal
  g.beginPath();
  g.arc(W / 2, 715, 62, 0, Math.PI * 2);
  g.fillStyle = medal;
  g.fill();
  g.fillStyle = '#fff';
  g.font = font(800, 54);
  g.fillText(`#${opts.rank}`, W / 2, 734);

  g.fillStyle = '#3F3E3B';
  g.font = font(600, 28);
  g.fillText(
    t(
      `Peringkat ${opts.rank} kontributor laporan warga terverifikasi · ${monthLabel(opts.month)}`,
      `Rank ${opts.rank} verified community reporter · ${monthLabel(opts.month)}`,
    ),
    W / 2,
    835,
  );
  g.fillStyle = '#6B6A66';
  g.font = font(500, 24);
  g.fillText(
    (opts.verified != null
      ? t(`${opts.points} poin · ${opts.verified} laporan terverifikasi`, `${opts.points} points · ${opts.verified} verified reports`)
      : t(`${opts.points} poin`, `${opts.points} points`)) +
      t(' — terima kasih telah membantu sesama dengan data lapangan yang akurat.', ' — thank you for helping others with accurate field data.'),
    W / 2,
    880,
  );

  g.font = font(600, 20);
  g.fillStyle = '#8A8984';
  g.fillText(t('Mendukung SDG 13 (Aksi Iklim) & SDG 11 (Kota Berkelanjutan)', 'Supporting SDG 13 (Climate Action) & SDG 11 (Sustainable Cities)'), W / 2, 975);
  g.fillText(new Date().toLocaleDateString(getLang() === 'en' ? 'en-GB' : 'id-ID', { dateStyle: 'long' }), W / 2, 1008);

  if (opts.example) {
    g.save();
    g.translate(W / 2, H / 2);
    g.rotate(-0.35);
    g.fillStyle = 'rgba(215,25,32,0.10)';
    g.font = font(800, 200);
    g.fillText(t('CONTOH', 'SAMPLE'), 0, 60);
    g.restore();
  }
  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('png'))), 'image/png'));
}
