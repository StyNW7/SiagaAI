import { Award, History, Megaphone, Trophy } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { ErrorState } from '@/components/common/data-state';
import { PageHeader } from '@/components/common/layout-bits';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, Skeleton } from '@/components/ui/primitives';
import {
  BadgeGrid,
  ExampleNotice,
  HistoryList,
  MonthPicker,
  MyContributionCard,
  Podium,
  RankList,
  RewardsCard,
  RulesCard,
  SectionTitleRow,
} from '@/features/gamification/components';
import { isCurrentMonth, monthKey, monthLabel } from '@/features/gamification/rules';
import {
  useGamificationLive,
  useLeaderboard,
  useLeaderboardHistory,
  useMyContribution,
} from '@/features/gamification/use-gamification';
import { useDocumentTitle } from '@/hooks/use-misc';
import { formatNumber } from '@/lib/format';
import { t } from '@/lib/i18n';

export default function LeaderboardPage() {
  useDocumentTitle(t('Peringkat Relawan', 'Volunteer Leaderboard'));
  useGamificationLive();
  const [month, setMonth] = useState(monthKey(0));
  const lb = useLeaderboard(month);
  const history = useLeaderboardHistory(12);
  const me = useMyContribution();
  const rows = lb.data?.rows ?? [];
  const example = lb.data?.mode === 'example';
  const totalPoints = rows.reduce((s, r) => s + r.points, 0);
  const totalVerified = rows.reduce((s, r) => s + r.verified, 0);

  return (
    <div>
      <PageHeader
        eyebrow={
          <span className="inline-flex items-center gap-1.5">
            <Trophy className="size-3.5" /> {t('Gamifikasi · Laporan Warga', 'Gamification · Community Reports')}
          </span>
        }
        title={t('Peringkat Relawan Data', 'Data Volunteer Leaderboard')}
        description={t(
          'Poin hanya dari laporan warga yang terverifikasi benar. Bantu sesama dengan data lapangan real-time, naik level, dan raih apresiasi tiap bulan.',
          'Points come only from community reports verified as accurate. Help others with real-time field data, level up, and earn monthly appreciation.',
        )}
        mascot="success"
        actions={
          <Button asChild>
            <Link to="/app/community">
              <Megaphone /> {t('Kirim laporan', 'Send a report')}
            </Link>
          </Button>
        }
      />

      {example && <ExampleNotice className="mb-5" />}
      {!example && rows.some((r) => r.sample) && (
        <p className="mb-5 rounded-xl border border-dashed border-line-strong bg-raised px-3.5 py-2.5 text-[12.5px] text-muted">
          {t(
            'Nama berlabel CONTOH adalah data sampel untuk demonstrasi — tidak ikut rekap hadiah. Laporan warga asli langsung masuk peringkat yang sama.',
            'Names tagged SAMPLE are demo data — excluded from reward exports. Real resident reports join the same ranking instantly.',
          )}
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-12 lg:gap-6">
        <MyContributionCard className="min-w-0 lg:col-span-5" />

        <Card className="min-w-0 lg:col-span-7">
          <CardHeader className="flex-col items-stretch gap-3 sm:flex-row sm:items-center">
            <div className="min-w-0">
              <CardTitle>
                {isCurrentMonth(month) ? t('Papan bulan ini', 'This month') : monthLabel(month)}
              </CardTitle>
              <p className="mt-1 text-[12.5px] text-muted">
                {rows.length
                  ? t(
                      `${rows.length} kontributor · ${formatNumber(totalVerified)} laporan terverifikasi · ${formatNumber(totalPoints)} poin`,
                      `${rows.length} contributors · ${formatNumber(totalVerified)} verified reports · ${formatNumber(totalPoints)} pts`,
                    )
                  : monthLabel(month)}
              </p>
            </div>
          </CardHeader>
          <CardContent>
            <MonthPicker value={month} onChange={setMonth} />
            <div className="mt-5">
              {lb.isLoading ? (
                <Skeleton className="h-64" />
              ) : lb.isError ? (
                <ErrorState
                  title={t('Peringkat gagal dimuat', 'Could not load the leaderboard')}
                  onRetry={() => void lb.refetch()}
                />
              ) : rows.length === 0 ? (
                <div className="flex flex-col items-center gap-3 py-8 text-center">
                  <span className="grid size-14 place-items-center rounded-full bg-brand-soft text-brand">
                    <Trophy className="size-7" aria-hidden />
                  </span>
                  <p className="text-[15px] font-bold">
                    {isCurrentMonth(month)
                      ? t('Podium masih kosong — jadilah yang pertama!', 'The podium is still empty — be the first!')
                      : t('Tidak ada laporan terverifikasi bulan ini.', 'No verified reports that month.')}
                  </p>
                  <p className="max-w-sm text-[13px] text-muted">
                    {t(
                      'Kirim laporan kondisi sekitarmu. Setelah 3 warga lain mengonfirmasi, kamu langsung dapat +50 poin.',
                      'Report conditions around you. Once 3 other residents confirm it, you get +50 points.',
                    )}
                  </p>
                  {isCurrentMonth(month) && (
                    <Button asChild size="sm">
                      <Link to="/app/community">
                        <Megaphone /> {t('Buat laporan', 'Create a report')}
                      </Link>
                    </Button>
                  )}
                </div>
              ) : (
                <>
                  <Podium rows={rows} />
                  <div className="mt-5 border-t border-line pt-2">
                    <RankList rows={rows} />
                  </div>
                </>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="mt-8 grid gap-5 lg:grid-cols-12 lg:gap-6">
        <section className="min-w-0 lg:col-span-7" aria-labelledby="hist-title">
          <SectionTitleRow icon={<History />} title={t('Riwayat bulanan', 'Monthly history')} />
          <p id="hist-title" className="sr-only">
            {t('Riwayat juara tiap bulan', 'Champions of each month')}
          </p>
          {history.isLoading ? (
            <Skeleton className="h-64" />
          ) : history.isError ? (
            <ErrorState title={t('Riwayat gagal dimuat', 'Could not load history')} onRetry={() => void history.refetch()} />
          ) : (
            <HistoryList rows={history.data?.rows ?? []} mode={history.data?.mode ?? 'live'} />
          )}
        </section>
        <section className="min-w-0 lg:col-span-5" aria-labelledby="badge-title">
          <SectionTitleRow icon={<Award />} title={t('Lencana', 'Badges')} />
          <p id="badge-title" className="sr-only">
            {t('Lencana pencapaian', 'Achievement badges')}
          </p>
          <BadgeGrid me={me.data?.data ?? null} />
          {!me.data?.data && (
            <p className="mt-3 text-[12.5px] text-muted">
              {t('Lencana terbuka otomatis dari laporan & validasi yang terverifikasi.', 'Badges unlock automatically from verified reports & validations.')}
            </p>
          )}
        </section>
      </div>

      <div className="mt-8 grid gap-5 lg:grid-cols-2 lg:gap-6">
        <RulesCard className="min-w-0" />
        <RewardsCard className="min-w-0" history={history.data?.rows ?? []} mode={history.data?.mode ?? 'live'} />
      </div>
    </div>
  );
}
